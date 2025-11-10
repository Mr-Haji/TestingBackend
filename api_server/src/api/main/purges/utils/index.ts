import ClientError from "@linked/errors/ClientError";
import User from "@models/User";
import Item from "@models/Item";
import { ClientSession } from "mongoose";
import { createEvent, formatDate, getListDeliverer, livoLogo } from "@config/utils/misc";
import { reqUser } from "@defs/request";
import Order from "@models/Order";
import { IItem } from "@defs/item";
import { getFmtTimeline } from "@config/linked/utils";
import Transfer from "@models/Transfer";
import { updateItemsOrdersTracked } from "@modulesA/items/utils";
import { IPurge } from "@defs/purge";

// export const validatePurgeClient = async (client_id: string) => {
//   const exists = await User.exists({ role: "client", "client._id": client_id });
//   if (exists) return;
//   throw new ClientError("client doesnt exists", "client introuvable");
// };

export const validatePurgeItemsLight = async (item_ids: string[], client_id: string) => {
  const items = await Item.find({
    _id: { $in: item_ids },
    "client._id": client_id,
  }).lean();

  const itemNotFound = item_ids.find(id => !items.some(item => item._id === id));
  if (itemNotFound) {
    throw new ClientError(`${itemNotFound} not found`, `${itemNotFound} introuvable`);
  }

  return items;
};

export const finalizePurgeItems = async (
  purge_id: string,
  item_ids: string[],
  client_id: string,
  user: reqUser,
  session: ClientSession
) => {
  // also update orders
  const items = await Item.find({
    _id: { $in: item_ids },
    // "warehouse._id": user.warehouse!._id,
  }).lean();

  const itemNotFound = item_ids.find(id => !items.some(item => item._id === id));
  if (itemNotFound) {
    throw new ClientError(`${itemNotFound} not found`, `${itemNotFound} introuvable`);
  }

  for (let item of items) {
    if (item.client._id !== client_id) {
      throw new ClientError("Item belongs to another client", "l'article appartient à un autre client");
    }
    if (item.status !== "available" && item.status !== "missing" && item.status !== "with deliverer" && item.status !== "delivered") {
      throw new ClientError(
        `Item ${item._id} cannot be returned while it is ${item.status}`,
        `L'article ${item._id} ne peut pas être retourné tant qu'il est ${item.status}`
      );
    }

    if (item.locked_order) {
      const orderExists = await orderIsPresent(item.locked_order._id);
      if (orderExists) {
        throw new ClientError(
          `Item ${item._id} is locked for order ${item.locked_order._id}`,
          `L'article ${item._id} est securisé pour la commande ${item.locked_order._id}`
        );
      }
    }

    if (item.reserved_order) {
      const orderExists = await orderIsPresent(item.reserved_order._id);
      if (!orderExists) {
        item.reserved_order = undefined;
      } else {
        const swapped = await swapReservedOrderItem(item, session, item_ids);
        if (!swapped)
          throw new ClientError(
            `Item ${item._id} is needed for order ${item.reserved_order._id}`,
            `L'article ${item._id} est nécessaire pour la commande ${item.reserved_order._id}`
          );
      }
    }

    if (item.reserved_transfer) {
      const transferExists = await transferIsPresent(item.reserved_transfer._id);
      if (!transferExists) {
        item.reserved_transfer = undefined;
      } else {
        const swapped = await swapReservedTransferItem(item, session, item_ids);
        if (!swapped)
          throw new ClientError(
            `Item ${item._id} is needed for transfer ${item.reserved_transfer._id}`,
            `L'article ${item._id} est nécessaire pour le transfert ${item.reserved_transfer._id}`
          );
      }
    }
  }

  const { nModified } = await Item.updateMany(
    { _id: { $in: item_ids } },
    {
      $set: { purge: { _id: purge_id }, status: "returned" },
      $unset: { reserved_order: "", locked_order: "", reserved_transfer: "", deliverer: "" },
      $push: {
        timeline: getFmtTimeline("returned"),
        events: createEvent(user, "Item returned", "Article retourné"),
      },
    },
    { session }
  );
  if (nModified !== item_ids.length) {
    throw new ClientError("failed to modify", "impossible de modifier");
  }

  await updateItemsOrdersTracked(item_ids, "returned", true, session);

  return items;
};

async function swapReservedOrderItem(except_item: IItem, session: ClientSession, except_ids: string[]) {
  const order_id = except_item.reserved_order!._id;
  const order = await Order.findOne({ _id: order_id }, "target client").lean();
  if (!order) throw new Error(`Item ${except_item._id} for order that can't be found ${order_id}`);

  // get deliverers who can deliverer the order

  const okDeliverers = await getOrderDeliverers(except_item.warehouse!._id);

  const { n, nModified } = await Item.updateOne(
    {
      _id: { $nin: except_ids },
      "product._id": except_item.product._id,
      "warehouse._id": except_item.warehouse?._id,
      reserved_order: { $exists: false },
      reserved_transfer: { $exists: false },
      $or: [{ status: "available" }, { status: "with deliverer", "deliverer._id": { $in: okDeliverers } }],
    },
    { $set: { reserved_order: { _id: order._id, target: order.target } } },
    { session }
  );

  if (n !== 1) return false;
  if (nModified !== 1) return false;

  return true;
}

async function swapReservedTransferItem(except_item: IItem, session: ClientSession, except_ids: string[]) {
  const { n, nModified } = await Item.updateOne(
    {
      _id: { $nin: except_ids },
      "product._id": except_item.product._id,
      "warehouse._id": except_item.warehouse?._id,
      reserved_order: { $exists: false },
      reserved_transfer: { $exists: false },
      status: "available",
    },
    { $set: { reserved_transfer: except_item.reserved_transfer! } },
    { session }
  );

  if (n !== 1) return false;
  if (nModified !== 1) return false;

  return true;
}

async function getOrderDeliverers(warehouse_id: string) {
  const users = await User.find(
    { role: "deliverer", "deliverer.options.orders": true, active: true, "deliverer.warehouse._id": warehouse_id },
    "_id"
  ).lean();
  return users.map(u => u._id);
}

export async function getWarehouseByUserIds(userIds: string[]) {
  const users = await User.find({ _id: { $in: userIds } }, "warehouse._id").lean();
  return users.map(u => u.warehouse?._id);
}

export async function validatePurgeDeliverer(deliverer_id: string, warehouse_id: string) {
  const deliverer = await User.findOne({ _id: deliverer_id, "deliverer.warehouse._id": warehouse_id });
  if (deliverer?.role !== "deliverer") throw new ClientError(`Warehouse cannot use deliverer ${deliverer_id}`);
  if (!deliverer.deliverer.options.purges) {
    throw new ClientError(
      `Deliverer ${deliverer_id} does not have purges enabled`,
      `Livreur ${deliverer_id} n'a pas la fonctionalitee activee`
    );
  }
  return await getListDeliverer(deliverer);
}

async function transferIsPresent(transfer_id: string) {
  const exists = await Transfer.findOne({ _id: transfer_id });
  return exists;
}

async function orderIsPresent(order_id: string) {
  // @ts-ignore
  const exists = await Order.findOne({ _id: order_id, status: { $nin: ["cancelled", "draft","fulfilled"] } });
  return exists;
}

export async function getHtmlFromPurge(purges: IPurge[]) {

  const translations: { [key: string]: string } = {
    "onsite": "Sur place",
  }

  const _getTranslation = (key: string) => translations[key] || key;

  const client = purges[0].client;

  return `
<html>
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <script src="https://cdn.tailwindcss.com"></script>
    <title>purges-summary.pdf</title>
    <style>.styled-table td,.styled-table th{padding:10px 3px}@tailwind base;@tailwind components;@tailwind utilities;p,td{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen,Ubuntu,Cantarell,"Open Sans","Helvetica Neue",sans-serif}.styled-table td.data,.styled-table tr.data td{border-bottom:1px solid #f3f3f3}.styled-table td{text-align:center}</style>
  </head>
  <body>
    <div class="flex flex-col gap-y-[40px] h-screen">
      <div class="flex items-center justify-between bg-gray-50 px-[60px] py-[20px]">
        <img src="${livoLogo}" class="h-min w-[200px]" />
        <div>
          <table>
            <tbody>
              <tr>
                <td class="text-right opacity-50">Client:</td>
                <td class="pl-[10px] font-semibold">${client.brand.name}</td>
              </tr>
              <tr>
                <td class="text-right opacity-50">Telephone:</td>
                <td class="pl-[10px] font-semibold">${client.user.phone}</td>
              </tr>
              <tr>
                <td class="text-right opacity-50">Banque:</td>
                <td class="pl-[10px] font-semibold">${client.brand.name}</td>
              </tr>
              <tr>
              <td class="text-right opacity-50">Total Quantity</td>
              <td class="pl-[10px] font-semibold">${purges.reduce((acc, purge) => acc + purge.products!.reduce((acc, product) => acc + product.quantity, 0), 0)}</td>
              </tr>
              <tr>
                <td class="text-right opacity-50">Date:</td>
                <td class="pl-[10px] font-semibold">${formatDate(new Date())}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="flex flex-1 flex-col gap-y-[30px] px-[70px]">
        <table class="styled-table table w-full table-auto overflow-hidden rounded-lg">
          <thead>
            <tr class="bg-gray-100">
              <th></th>
              <th>ID</th>
              <th>Product</th>
              <th>Phone</th>
              <th>Quantity</th>
              <th>Type</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${purges.map((purge, index) => `
              <tr class="data">
                <td>${index + 1}</td>
                <td>${purge._id}</td>
                <td>
                  <ul>
                    ${purge.products!.map(product => `
                      <li>${product.product.name}</li>
                    `).join("")}
                  </ul>
                </td>
                <td>
                  <ul>
                    ${purge.products!.map(product => `
                      <li>${product.product.refr || "-"}</li>
                    `).join("")}
                  </ul>
                </td>
                <td>
                  <ul>
                    ${purge.products!.map(product => `
                      <li>${product.quantity}</li>
                    `).join("")}
                  </ul>
                </td>
                <td>${_getTranslation(purge.kind)}</td>
                <td>${purge.status}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
        <div class="flex justify-between items-end flex-1 pb-[100px]">
          <p class="font-bold">Cachet et/ou signature societe</p>
          <p class="font-bold">Cachet et/ou signature client</p>
        </div>
      </div>
    </div>
  </body>
</html>
`;
}
