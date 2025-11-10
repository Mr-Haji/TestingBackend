import ClientError from "@linked/errors/ClientError";
import { createEvent, getCityWarehouses, getDocumentClient, getListWarehouse, getRandomIndex } from "@config/utils/misc";
import { IItem } from "@defs/item";
import { reqUser } from "@defs/request";
import { ITransfer } from "@defs/transfer";
import { DocumentClient, ListContainer, ListItem, ListProduct, ListWarehouse, MinimalWarehouse } from "@defs/utils";
import Container from "@models/Container";
import Item from "@models/Item";
import Order from "@models/Order";
import Product from "@models/Product";
import Transfer from "@models/Transfer";
import User from "@models/User";
import { addContainer } from "@modulesA/containers/services/addContainer";
import { editContainer } from "@modulesA/containers/services/editContainer";
import { ClientSession, FilterQuery } from "mongoose";
import { getFmtTimeline } from "@config/linked/utils";
import { IWarehouse } from "../../../../config/linked/types/warehouse";
import { string } from "joi";
import { IUser } from "../../../../config/linked/types/user";
import { updateItemsOrdersTracked } from "@modulesA/items/utils";

export const validateTransferFromTo = async (data: {
  from_city?: string;
  to_city?: string;
  from_warehouse?: string;
  to_warehouse?: string;
}) => {
  if (!data.from_city && !data.from_warehouse) {
    throw new ClientError(`from_city or from_warehouse must be specified`);
  }

  if (!data.to_city && !data.to_warehouse) {
    throw new ClientError(`to_city or to_warehouse must be specified`);
  }

  const senderWarehouse = await User.findOne(
    {
      role: "warehouse",
      "warehouse.working_cities": data.from_city || { $exists: true },
      "warehouse._id": data.from_warehouse || { $exists: true },
    },
    "warehouse"
  ).lean();

  if (!senderWarehouse?.warehouse) {
    throw new ClientError(
      `Cannot transfer from ${data.from_city || data.from_warehouse}`,
      `Impossible de transférer de ${data.from_city || data.from_warehouse}`
    );
  }
  const receiverWarehouse = await User.findOne(
    {
      role: "warehouse",
      "warehouse.working_cities": data.from_city || { $exists: true },
      "warehouse._id": data.from_warehouse || { $exists: true },
    },
    "warehouse"
  ).lean();

  if (!receiverWarehouse?.warehouse) {
    throw new ClientError(
      `Cannot transfer from ${data.from_city || data.from_warehouse}`,
      `Impossible de transférer de ${data.from_city || data.from_warehouse}`
    );
  }

  if (
    senderWarehouse.warehouse.main ||
    receiverWarehouse.warehouse.main ||
    (senderWarehouse.warehouse.options.transfer_out && receiverWarehouse.warehouse.options.transfer_in)
  ) {
    return {
      from_city: senderWarehouse.warehouse.city,
      to_city: receiverWarehouse.warehouse.city,
      from_warehouse: { _id: senderWarehouse.warehouse._id, name: senderWarehouse.warehouse.name },
      to_warehouse: { _id: receiverWarehouse.warehouse._id, name: receiverWarehouse.warehouse.name },
    };
  }

  throw new ClientError(`Cannot transfer between ${senderWarehouse.warehouse.city} and ${receiverWarehouse.warehouse.city}`);
};

export const validateTransferProducts = async (
  field_products: { product_id: string; quantity: number }[],
  user: reqUser
): Promise<{ products: ListProduct[]; client: DocumentClient }> => {
  const product_ids = field_products.map(pr => pr.product_id);
  let nonFoundProducts = [...product_ids];

  const products = await Product.find({
    _id: { $in: product_ids },
    "client._id": user.role === "client" ? user.client._id : { $exists: true },
  }).lean();

  const listProducts: ListProduct[] = [];

  for (const product of products) {
    nonFoundProducts = nonFoundProducts.filter(id => id !== product._id);
    if (product.client._id !== products[0]?.client._id) {
      throw new ClientError("clients not matching", "Les clients ne correspondent pas");
    }

    const quantity = field_products.find(pr => pr.product_id === product._id)?.quantity;
    if (!quantity) throw new Error("failed to match items quantity. [crit]");
    listProducts.push({
      product: { _id: product._id, name: product.name, image: product.image, refr: product.refr },
      quantity,
    });
  }

  if (nonFoundProducts.length) {
    throw new ClientError(`Products not found ${nonFoundProducts[0]}`, `Produits non trouvés ${nonFoundProducts[0]}`);
  }

  return {
    products: listProducts,
    client: await getDocumentClient(user.role === "client" ? user : products[0].client._id),
  };
};

export const reserveTransferItems = async (
  transfer_id: string,
  dest_data: {
    from_warehouse?: string;
    to_warehouse?: string;
    from_city?: string;
    to_city?: string;
  },
  products: { product_id: string; quantity: number }[],
  session: ClientSession,

  locked_order_id?: string
): Promise<{
  items: ListItem[];
  from_warehouse: MinimalWarehouse;
  to_warehouse: MinimalWarehouse;
  to_warehouse_lock_items: boolean;
}> => {
  let fromWarehouses: ListWarehouse[] | undefined;
  let toWarehouses: ListWarehouse[] | undefined;

  if (dest_data.from_warehouse) {
    const wh = await getListWarehouse(dest_data.from_warehouse);
    fromWarehouses = [wh];
  } else if (dest_data.from_city) {
    const warehouses = await getCityWarehouses(dest_data.from_city);
    fromWarehouses = warehouses;
  }

  if (dest_data.to_warehouse) {
    const wh = await getListWarehouse(dest_data.to_warehouse);
    toWarehouses = [wh];
  } else if (dest_data.to_city) {
    const warehouses = await getCityWarehouses(dest_data.to_city);
    toWarehouses = warehouses;
  }

  if (!fromWarehouses?.length) {
    throw new ClientError(
      `Cannot create transfer from ${dest_data.from_city || dest_data.from_warehouse} `,
      `Impossible de créer un transfert de ${dest_data.from_city || dest_data.from_warehouse}`
    );
  }
  if (!toWarehouses?.length) {
    throw new ClientError(
      `Cannot create transfer to ${dest_data.to_city || dest_data.to_warehouse} `,
      `Impossible de créer un transfert à ${dest_data.to_city || dest_data.to_warehouse}`
    );
  }

  // should validate permissions
  // random for now.
  const fromWarehouse = fromWarehouses[getRandomIndex(fromWarehouses.length)];
  const toWarehouse = toWarehouses[getRandomIndex(toWarehouses.length)];

  const itemsToReserve: IItem[] = [];
  const itemIds: string[] = [];
  let itemsCount: number = 0;

  const filter: FilterQuery<IItem> = {
    status: "available",
    "warehouse._id": fromWarehouse._id,
    reserved_transfer: { $exists: false },
    reserved_order: { $exists: false },
  };

  if (!locked_order_id) filter["locked_order"] = { $exists: false };
  else filter["locked_order._id"] = locked_order_id;

  for (let { product_id, quantity } of products) {
    const items = await Item.find({ ...filter, "product._id": product_id })
      .lean()
      .limit(quantity);

    if (items.length !== quantity) {
      throw new ClientError("Insufficient items", "Quantité insuffisante");
    }
    itemsToReserve.push(...items);
    itemIds.push(...items.map(it => it._id));
    itemsCount += quantity;
  }

  const changes: Partial<IItem> = {
    reserved_transfer: { _id: transfer_id, from_city: fromWarehouse.city, to_city: toWarehouse.city },
  };

  const { nModified } = await Item.updateMany(
    {
      _id: { $in: itemIds },
      ...filter,
    },
    { $set: changes },
    { session }
  );

  if (nModified !== itemsCount) {
    throw new Error("could not save all changes. [crit]");
  }

  return {
    items: itemsToReserve.map(it => ({ _id: it._id, product: { _id: it.product._id } })),
    from_warehouse: { _id: fromWarehouse._id, name: fromWarehouse.name, city: fromWarehouse.city },
    to_warehouse: { _id: toWarehouse._id, name: toWarehouse.name, city: toWarehouse.city },
    to_warehouse_lock_items: toWarehouse.options.lock_items,
  };
};

export const validateTransferItems = async (
  transfer: { _id: string; to_city: string; from_city: string },
  container: ListContainer,
  warehouse_id: string,
  item_ids: string[],
  user: reqUser,
  session: ClientSession,
  locked_order_id?: string
) => {
  const items = await Item.find({
    _id: { $in: item_ids },
    "warehouse._id": warehouse_id,
  }).lean();

  const itemNotFound = item_ids.find(id => !items.some(it => it._id === id));
  if (itemNotFound) {
    throw new ClientError(`item ${itemNotFound} not found`, `L'article ${itemNotFound} introuvable`);
  }

  const reserved_items = await getReservedTransferItems(transfer._id);
  let itemsReservedAndUnused = reserved_items.filter(item => !items.some(it => it._id === item._id));

  for (let item of items) {
    if (item.status !== "available") {
      throw new ClientError(
        `Item ${item._id} cannot be used while it is: ${item.status}`,
        `L'article ${item._id} ne peut pas être utilisé lorsqu'il est: ${item.status}`
      );
    }

    if (item.reserved_transfer?._id === transfer._id) {
      // itemsReservedAndUnused = itemsReservedAndUnused.filter((it) => it._id !== item._id);
      console.log("item is reserved for this transfer, keep going...");
      continue;
    }

    if (item.locked_order) {
      if (item.locked_order._id !== locked_order_id) {
        throw new ClientError(`item is locked for order ${item.locked_order._id}`);
      }
    }

    if (!item.reserved_order && !item.reserved_transfer) {
      const swapItem = itemsReservedAndUnused.find(it => it.product._id === item.product._id);
      if (!swapItem) throw new ClientError(`item ${item._id} cannot be used`, `L'article ${item._id} ne peut pas être utilisé`);

      const { nModified } = await Item.updateOne(
        { _id: swapItem._id, "reserved_transfer._id": transfer._id },
        { $unset: { reserved_transfer: "" } },
        { session }
      );

      if (nModified !== 1) {
        throw new ClientError("Failed to save changes", "Impossible de sauvegarder les modifications");
      }
      itemsReservedAndUnused = itemsReservedAndUnused.filter(it => it._id !== swapItem._id);
      console.log(`item is not reserved for anything, swapped with item ${swapItem._id}, which WAS reserved.`);
      continue;
    }

    if (item.reserved_order) {
      const swapItem = itemsReservedAndUnused.find(it => it.product._id === item.product._id);
      if (!swapItem)
        throw new ClientError(
          `Item ${item._id} cannot be used; needed for order ${item.reserved_order._id}`,
          `L'article ${item._id} ne peut pas être utilisé; nécessaire pour la commande ${item.reserved_order._id}`
        );
      const { nModified } = await Item.updateOne(
        {
          _id: swapItem._id,
          "reserved_transfer._id": transfer._id,
        },
        {
          $set: { reserved_order: item.reserved_order },
          $unset: { reserved_transfer: "" },
        },
        { session }
      );
      if (nModified !== 1) {
        throw new ClientError("Failed to save changes", "Impossible de sauvegarder les modifications");
      }
      itemsReservedAndUnused = itemsReservedAndUnused.filter(it => it._id !== swapItem._id);
      console.log(`item was reserved an order, swapped with item ${swapItem._id}, which was reserved for THIS transfer.`);

      continue;
    }

    if (item.reserved_transfer) {
      const swapItem = itemsReservedAndUnused.find(it => it.product._id === item.product._id);

      if (!swapItem) {
        throw new ClientError(
          `item ${item._id} cannot be used; It's need for transfer ${item.reserved_transfer._id}`,
          `L'article ${item._id} ne peut pas être utilisé; Il est nécessaire pour le transfert ${item.reserved_transfer._id}`
        );
      }
      const { nModified } = await Item.updateOne(
        {
          _id: swapItem._id,
          "reserved_transfer._id": transfer._id,
        },
        {
          $set: { reserved_transfer: item.reserved_transfer },
        },
        { session }
      );

      if (nModified !== 1) {
        throw new ClientError("Failed to save changes", "Impossible de sauvegarder les modifications");
      }

      itemsReservedAndUnused = itemsReservedAndUnused.filter(it => it._id !== swapItem._id);

      console.log(
        `item was reserved for another transfer, swapped with item ${swapItem._id}, which was reserved for THIS transfer.`
      );
      continue;
    }
  }

  if (itemsReservedAndUnused.length) {
    throw new ClientError(`Missing Item: ${itemsReservedAndUnused[0]._id}`, `Article manquant: ${itemsReservedAndUnused[0]._id}`);
  }

  if (items.length !== reserved_items.length) {
    throw new ClientError(
      `Expected ${reserved_items.length}; received ${items.length}`,
      `Nombre d'articles attendu: ${reserved_items.length}; nombre d'articles reçus: ${items.length}`
    );
  }

  const changes: Partial<IItem> = {
    reserved_transfer: transfer,
    transfer: transfer,
    container: container,
    status: "undergoing transfer",
  };

  if (locked_order_id) {
    changes["locked_order"] = { _id: locked_order_id };
    const { ok } = await Order.updateOne({ _id: locked_order_id }, { $set: { locked_items: true } }, { session });
    if (!ok) throw new Error(`failed to lock order ${locked_order_id} `);
  }

  const { nModified } = await Item.updateMany(
    { _id: { $in: item_ids } },
    {
      $set: changes,
      $push: {
        timeline: getFmtTimeline("undergoing transfer"),
        events: {
          $each: [
            createEvent(
              user,
              `Item Taken for Transfer to ${transfer.to_city} `,
              `Article pris pour le transfert à ${transfer.to_city}`,
              `transfer ${transfer._id}`
            ),
            createEvent(
              user,
              `Item Added to container headed ${transfer.to_city} `,
              `Article ajouté au contenaire allant à ${transfer.to_city}`,
              `container ${container._id}`
            ),
          ],
        },
      },
      $unset: { reserved_order: "", expected_warehouse: "" },
    },
    { session }
  );

  if (nModified !== item_ids.length) {
    throw new ClientError(`Could not modify item, try again`);
  }

  // isHome is hardcoded to false?
  await updateItemsOrdersTracked(item_ids, "undergoing transfer", false, session);
  return items;
};

export const unreserveTransferItems = async (transfer_id: string, user: reqUser, session: ClientSession) => {
  await Item.updateMany(
    {
      "reserved_transfer._id": transfer_id,
    },
    {
      $unset: { reserved_transfer: "" },
    },
    { session }
  );
};

export const releaseTransferItems = async (
  transfer_id: string,
  user: reqUser,
  session: ClientSession,
  alsoUnreserve?: boolean
) => {
  const rest: { [key: string]: string } = {};
  if (alsoUnreserve) rest["reserved_transfer"] = "";

  const items = await Item.find({ "transfer._id": transfer_id, status: "undergoing transfer" }, "warehouse.main").lean();

  if (items.length < 1) return;
  const isHome = items[0].warehouse!.main;
  const item_ids = items.map(it => it._id);

  await Item.updateMany(
    { _id: { $in: item_ids } },
    {
      $unset: { transfer: "", container: "", ...rest },
      $set: { status: "available" },
      $push: {
        timeline: getFmtTimeline("available"),
        events: createEvent(user, "Item returned to warehouse", "Article retourné au dépôt"),
      },
    },
    { session }
  );

  await updateItemsOrdersTracked(item_ids, "available", isHome, session);
};

export const getCurrentContainerOld = async (
  user: reqUser & { role: "warehouse" },
  to_city: string,
  session: ClientSession
): Promise<ListContainer> => {
  const destWh = (
    await User.findOne(
      {
        $or: [{ "warehouse.city": to_city }, { "warehouse.working_cities": to_city }],
      },
      "warehouse._id"
    ).lean()
  )?.warehouse;

  if (!destWh) throw new Error(`could not find destination warehouse. [crit]`);
  const container = await Container.findOne({
    "from_warehouse._id": user.warehouse._id,
    "to_warehouse._id": destWh._id,
    status: "pending",
  }).lean();

  if (container) {
    return {
      _id: container._id,
      to_warehouse: container.to_warehouse,
      from_warehouse: container.from_warehouse,
    };
  }

  const newContainer = await addContainer({ to_warehouse_id: destWh._id }, user, session);
  return {
    _id: newContainer._id,
    to_warehouse: newContainer.to_warehouse,
    from_warehouse: newContainer.from_warehouse,
  };
};

export const getCurrentContainer = async ({
  user,
  to_warehouse_id,
  session,
}: {
  user: reqUser & { role: "warehouse" };
  to_warehouse_id: string;
  session: ClientSession;
}): Promise<ListContainer> => {
  const container = await Container.findOne({
    "from_warehouse._id": user.warehouse._id,
    "to_warehouse._id": to_warehouse_id,
    status: "pending",
  }).lean();

  if (container) {
    return {
      _id: container._id,
      to_warehouse: container.to_warehouse,
      from_warehouse: container.from_warehouse,
    };
  }

  const newContainer = await addContainer({ to_warehouse_id: to_warehouse_id }, user, session);
  return {
    _id: newContainer._id,
    to_warehouse: newContainer.to_warehouse,
    from_warehouse: newContainer.from_warehouse,
  };
};

export const checkContainerResolved = async (
  container_id: string,
  ignore_transfer_id: string,
  user: reqUser,
  session: ClientSession
) => {
  const otherTransfer = await Transfer.exists({
    _id: { $ne: ignore_transfer_id },
    status: { $ne: "fulfilled" },
  });
  if (otherTransfer) return;
  await editContainer(container_id, { status: "resolved" }, user, session);
};

export const ensureContainerNotSent = async (container_id?: string) => {
  if (!container_id) return;
  const isPending = await Container.exists({ _id: container_id, status: "pending" });
  if (isPending) return;
  throw new ClientError(`Transfer's container has already been sent`, `Le conteneur du transfert a déjà été envoyé`);
};

export const addTransferToContainer = async (transfer: ITransfer, container_id: string, session: ClientSession) => {
  const { n, nModified, ok } = await Container.updateOne(
    { _id: container_id },
    {
      $push: {
        transfers: {
          _id: transfer._id,
          to_city: transfer.to_city,
          from_city: transfer.from_city,
          items: transfer.items,
        },
      },
    },
    { session }
  );

  if (!ok || n !== 1 || nModified !== n) {
    console.log(ok, n, nModified);
    throw new Error("failed to add transfer to container");
  }
};

export const removeTransferFromContainer = async (transfer_id: string, container_id: string, session: ClientSession) => {
  const { n, nModified, ok } = await Container.updateOne(
    { _id: container_id },
    {
      $pull: { transfers: { _id: transfer_id } },
    },
    { session }
  );

  if (!ok || n !== 1 || nModified !== n) {
    console.log(ok, n, nModified, transfer_id, container_id);
    throw new Error("failed to remove transfer from container");
  }
};

async function getReservedTransferItems(transfer_id: string): Promise<ListItem[]> {
  const items = await Item.find({ "reserved_transfer._id": transfer_id }, "product._id").lean();
  return items.map(item => ({ _id: item._id, product: { _id: item.product._id } }));
}

export async function handleStuckItems(transfer_id: string, session: ClientSession) {
  await Item.updateMany(
    { $or: [{ "transfer._id": transfer_id }, { "reserved_transfer._id": transfer_id }] },
    { $unset: { transfer: "", reserved_transfer: "" }, $set: { status: "missing" } },
    { session }
  );
}
