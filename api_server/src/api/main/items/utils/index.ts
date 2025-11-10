import { ClientSession, Document } from "mongoose";
import ClientError from "@linked/errors/ClientError";
import { IItem } from "@defs/item";
import Item from "@models/Item";
import Order from "@models/Order";
import Container from "@models/Container";
import { reqUser } from "@defs/request";
import { editContainer } from "@modulesA/containers/services/editContainer";
import { ListWarehouse } from "@defs/utils";
import PromptError from "@config/linked/errors/PromptError";
import { IOrder } from "../../../../config/linked/types/order";
import { IClient } from "../../../../config/linked/types/client";
import User from "../../../../config/linked/models/User";
import assert from "assert";
import Transfer from "../../../../config/linked/models/Transfer";
import { createEvent, getListDeliverer } from "../../../../config/utils/misc";

export const createItems = async (props: Partial<IItem>, quantity: number, session: ClientSession) => {
  const items = [...Array(quantity)].map(_ => new Item(props));
  await Item.insertMany(items, { session });
  return items;
};

// deliverer tries to take an item
export const handleDelivererTakeItem = async (
  item: IItem & Document,
  user: reqUser & { role: "deliverer" },
  session: ClientSession
): Promise<IItem & Document> => {
  // if item is not reserved for anything ok.
  if (!item.reserved_transfer && !item.reserved_order) return item;

  // if its reserved for an order
  if (item.reserved_order) {
    const order = await Order.findOne({ _id: item.reserved_order._id }, "deliverer status reserved_items");
    if (!order) throw new Error(`item reserved for an order that cannot be found: ${item.reserved_order._id}`);

    // if reserved order has no deliverer => let him take it;
    if (!order.deliverer) {
      // if locked order automatically assign deliverer
      if (item.locked_order && order.status === "pending") {
        order.deliverer = await getListDeliverer(user);
        await order.save({ session });
      }
      return item;
    }

    // if he is the deliverer => let him take it
    if (order.deliverer && order.deliverer._id === user._id) return item;

    // orders that the orders' deliverer can deliverer
    const okOrders = await getOrdersHeCanDeliver(order.deliverer._id, item.warehouse!);

    // a matching item that is either available or with this deliverer that is either not reserved for any order, or is reserved for an order that the current items reserved_order deliverer can deliver.
    const replacementItem = await Item.findOne({
      _id: { $ne: item._id }, // may have been finding the same item and throwing off all reserved.
      "product._id": item.product._id,
      "warehouse._id": item.warehouse!._id,
      reserved_transfer: { $exists: false },
      $or: [
        {
          status: "available",
          $or: [{ reserved_order: { $exists: false } }, { "reserved_order._id": { $in: okOrders } }],
        },
        {
          status: "with deliverer",
          "deliverer._id": user._id,
          $or: [{ reserved_order: { $exists: false } }, { "reserved_order._id": { $in: okOrders } }],
        },
      ],
    });

    if (!replacementItem) {
      throw new ClientError(
        `could not take item ${item._id} it is needed for order ${item.reserved_order._id}`,
        `Impossible de prendre l'article ${item._id} il est nécessaire pour la commande ${item.reserved_order._id}`
      );
    }
    [item.reserved_order, replacementItem.reserved_order] = [replacementItem.reserved_order, item.reserved_order];

    await replacementItem.save({ session });
    // await item.save({ session });
    return item;
  }

  if (item.reserved_transfer) {
    // get orders this user can deliverer
    const okOrders = await getOrdersHeCanDeliver(user._id, item.warehouse!);

    // find an item that this deliverer can take, either is not reserved for anything, or is reserved for an order he can deliverer.
    const replacementItem = await Item.findOne({
      "product._id": item.product._id,
      "warehouse._id": item.warehouse!._id,
      status: "available",
      reserved_transfer: { $exists: false },
      $or: [{ reserved_order: { $exists: false } }, { "reserved_order._id": { $in: okOrders } }],
    });

    if (!replacementItem) {
      throw new ClientError(
        `could not take item ${item._id} it is needed for transfer ${item.reserved_transfer._id}`,
        `Impossible de prendre l'article ${item._id} il est nécessaire pour le transfert ${item.reserved_transfer._id}`
      );
    }

    if (replacementItem.reserved_order) {
      item.reserved_order = replacementItem.reserved_order;
      replacementItem.reserved_order = undefined;
    }

    replacementItem.reserved_transfer = item.reserved_transfer;
    item.reserved_transfer = undefined;
    await replacementItem.save({ session });
    //  await item.save({ session })
    return item;
  }

  console.error("code should not reach here");
  return item;
};

export const stopItemReservedOrder = async (item_id: string, order_id: string, user: reqUser, session: ClientSession) => {
  //   const order = await editOrder(order_id, { reset: true }, user, session, {
  //     event: `Reserved Item taken by warehouse`,
  //     related: `item ${item_id}`,
  //   });
  //   await order.save({ session });
  //  bug? item reserve again or unreserve?
};

const ORDER_INPROGRESS_CONFIRM_TEXT = "item-order-inprogress";

// export const ensureReservedOrderNotInProgress = async (
//   order_id: string,
//   item_id: string,
//   user: reqUser,
//   session: ClientSession,
//   confirm_text?: string
// ) => {
//   const isInProgress = await Order.exists({ _id: order_id, status: "in progress" });
//   if (!isInProgress) return;
//   // if (confirm_text === ORDER_INPROGRESS_CONFIRM_TEXT) return await stopItemReservedOrder(item_id, order_id, user, session);
//   throw new PromptError(
//     `item order ${order_id} is in progress`,
//     `article pour commande ${order_id} qui est en route`,
//     ORDER_INPROGRESS_CONFIRM_TEXT
//   );
// };

export const ensureReservedOrderNotInProgress2 = async (item: IItem, session: ClientSession) => {
  if (!item.reserved_order || !item.deliverer) return;
  const isInProgress = await Order.exists({ _id: item.reserved_order._id, status: "in progress" });
  if (!isInProgress) return;

  // item is reserved for order in progress

  // so see if deliverer has an item of the same product that is not reserved for anything;
  const delivererItems = await Item.find({
    "product._id": item.product._id,
    "warehouse._id": item.warehouse!._id,
    status: "with deliverer",
    // if in progress means its with a deliverer
    "deliverer._id": item.deliverer._id,
  });
  let swappableItem: (IItem & Document) | undefined;

  // try to find an item reserved for nothing first
  for (const delItem of delivererItems) {
    if (delItem.reserved_order) continue;
    // found an item not reserved for anything
    swappableItem = delItem;
    break;
  }

  // none unreserved
  // find one that is not for an "in progress" order;
  if (!swappableItem) {
    const pendingReservedOrders: Array<Pick<IOrder, "_id" | "status">> = await Order.find(
      {
        //
        _id: { $in: delivererItems.map(it => it.reserved_order?._id).filter(id => !!id) as string[] },
        //
        status: "pending",
      },
      null,
      {
        projection: { status: 1 },
      }
    ).lean();

    const pendingOrderIds = pendingReservedOrders.map(or => or._id);

    swappableItem = delivererItems.find(it => !!it.reserved_order && pendingOrderIds.includes(it.reserved_order._id));
  }

  if (!swappableItem) {
    throw new PromptError(
      `item order ${item.reserved_order._id} is in progress`,
      `article pour commande ${item.reserved_order._id} qui est en route`,
      ORDER_INPROGRESS_CONFIRM_TEXT
    );
  }

  // swap reserved
  [item.reserved_order, swappableItem.reserved_order] = [swappableItem.reserved_order, item.reserved_order];
  await swappableItem.save({ session });
};

export const orderHasStarted = async (order_id: string) => {
  const hasStarted = await Order.exists({ _id: order_id, $or: [{ status: "in progress" }, { status: "problem" }] });
  return hasStarted;
};

export const ensureContainerHasArrived = async (container_id: string, user: reqUser, session: ClientSession) => {
  const notArrived = await Container.exists({ _id: container_id, status: "sent" });
  if (!notArrived) return;
  await editContainer(container_id, { status: "arrived" }, user, session);
};

const getOrdersHeCanDeliver = async (deliverer_id: string, warehouse: ListWarehouse): Promise<string[]> => {
  const orders = await Order.find(
    {
      "target.city": { $in: warehouse.working_cities },
      $or: [{ "deliverer._id": deliverer_id }, { status: "pending", deliverer: { $exists: false } }],
    },
    "_id"
  ).lean();

  return orders.map(order => order._id);
};

export const getItemClientInfo = async (client_id: string, reqRole: reqUser["role"]) => {
  const user = await User.findOne({ role: "client", isMainUser: true, "client._id": client_id }).lean();
  if (!user) return {};
  assert(user.role === "client");

  const returnData: { brand: IClient["brand"]; user?: { name: string; phone: string } } = { brand: user?.client!.brand };

  if (["admin", "followup", "commercial"].includes(reqRole)) returnData["user"] = { name: user?.name, phone: user?.phone };

  return returnData;
};

export const validateManualItemLock = async (order_id: string, item_product: IItem["product"]) => {
  const order = await Order.findOne({ _id: order_id }, "status products locked_items reserved");
  if (!order) throw new ClientError(`order ${order_id} does not exist`, `commande ${order_id} n'existe pas`);
  if (!order.locked_items) {
    throw new ClientError(`order ${order_id} does not have locked items`, `commande ${order_id} n'a pas d'articles bloqués`);
  }
  if (order.reserved) {
    throw new ClientError(
      `order has items reserved for it. Unreserve order first`,
      `commande a des articles réservés pour elle. Désactivez d'abord la commande`
    );
  }

  // minor products validation
  const itemBelongs = order.products.some(pr => pr.product._id === item_product._id);
  if (!itemBelongs)
    throw new ClientError(
      `order has no item with product ${item_product._id} (${item_product.name})`,
      `commande n'a pas d'article avec le produit ${item_product._id} (${item_product.name})`
    );
};

export const orderRequiresResend = async (order_id: string) => {
  // order is still active and requires locked items
  const order = await Order.findOne({ _id: order_id, locked_items: true });
  if (!order) return false;
  if (order.status === "cancelled") return false;
  if (order.status === "fulfilled") return false;
  if (order.status === "draft") {
    //  unlock item?
    //  unlock order?
    return false;
  }

  return true;
};

export const orderSurplusLockedItems = async (order_id: string) => {
  const order = await Order.findOne({ _id: order_id }, "products").lean();
  if (!order) throw new Error(`order ${order_id} does not exist`);

  const requested_order_items = order.products.reduce((acc, pr) => acc + pr.quantity, 0);
  const locked_order_items = await Item.countDocuments({ "locked_order._id": order_id });

  // more items locked than requested
  return locked_order_items > requested_order_items;
};

export const handleWarehouseTakeItem = async (item: IItem & Document, session: ClientSession): Promise<IItem & Document> => {
  // if taking item from deliverer, remove deliverer from order
  if (item.locked_order && item.deliverer) {
    const { ok, n, nModified } = await Order.updateOne(
      { _id: item.locked_order._id, "deliverer._id": item.deliverer._id },
      { $unset: { deliverer: "" } },
      { session }
    );
  }
  return item;
};

export async function updateItemsOrdersTracked(item_ids: string[], status: string, isHome: boolean, session: ClientSession) {
  const { ok, n, nModified } = await Order.updateMany(
    { tracked_items: { $elemMatch: { _id: { $in: item_ids }, newOrder: { $exists: false } } } },
    {
      $set: {
        "tracked_items.$[elem].status": status,
        "tracked_items.$[elem].isHome": isHome,
      },
    },
    {
      arrayFilters: [{ "elem._id": { $in: item_ids }, "elem.newOrder": { $exists: false } }],
      session,
    }
  );

  if (!ok) return; // fail silently
}
