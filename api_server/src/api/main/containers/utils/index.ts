import ClientError from "@linked/errors/ClientError";
import { ListWarehouse } from "@defs/utils";
import Transfer from "@models/Transfer";
import User from "@models/User";
import Item from "@models/Item";
import { ClientSession } from "mongoose";
import { reqUser } from "@defs/request";
import { editTransfer } from "@modulesA/transfers/services/editTransfer";
import { createEvent } from "@config/utils/misc";
import { IContainer } from "@defs/container";
import { getFmtTimeline } from "@config/linked/utils";
import Order from "@models/Order";
import { IUser } from "@defs/user";

// export const validateToWarehouse = async (
//   warehouse_id: string
// ): Promise<ListWarehouse> => {
//   const wh = await User.findOne(
//     {
//       role: "warehouse",
//       "warehouse._id": warehouse_id,
//     },
//     "warehouse._id warehouse.city"
//   ).lean();

//   if (wh) return wh.warehouse!;
//   throw new ClientError("warehouse not found", "depot introuvable");
// };

export const getCityWarehouse = async (city: string): Promise<ListWarehouse> => {
  const user = await User.findOne(
    {
      role: "warehouse",
      $or: [{ "warehouse.city": city }, { "warehouse.working_cities": city }],
    },
    "name phone warehouse.name warehouse.city warehouse.bank warehouse.working_cities warehouse.options"
  ).lean();

  if (!user) throw new ClientError(`warehouse in ${city} not found`, `depot ${city} introuvable`);

  return {
    _id: user.warehouse!._id,
    name: user.warehouse!.name,
    main: user.warehouse!.main,
    city: user.warehouse!.city,
    working_cities: user.warehouse!.working_cities,
    bank: user.warehouse!.bank,
    options: user.warehouse!.options,
    user: { _id: user._id, name: user.name, phone: user.phone },
  };
};

export const releaseContainerTransfers = async (container_id: string, user: reqUser, session: ClientSession) => {
  const transfers = await Transfer.find({
    status: "in progress",
    "container._id": container_id,
  }).lean();
  for (const { _id } of transfers) {
    await editTransfer(_id, { status: "pending" }, user, session);
  }
};

export const handleResolvedContainer = async (container_id: string, user: reqUser, session: ClientSession) => {
  // why not editItem()?
  const missingItems = await Item.updateMany(
    { status: "undergoing transfer", "container._id": container_id },
    {
      $set: { status: "missing" },
      $push: {
        timeline: getFmtTimeline("missing"),
        events: createEvent(user, "Item missing", "Article manquant"),
      },
    },
    { session }
  );

  return missingItems.nModified;
};

export const getContainerItemMetadata = async (container: IContainer) => {
  // items scanned from container (poor design, can't will not know container responsible for error state)
  const previouslyScanned = await Item.find(
    { "container._id": { $ne: container._id }, "events.related": `container ${container._id}` },
    "_id expected_warehouse._id client._id product.name"
  ).lean();

  let client_ids = previouslyScanned.map((item) => item.client._id);

  // items still connected to container
  const currentItems = await Item.find({
    _id: { $nin: previouslyScanned.map(it => it._id) },
    "container._id": container._id,
  }).lean();
  
  client_ids = client_ids.concat(currentItems.map((currentItem) => currentItem.client._id));

  client_ids = [...new Set(client_ids)];

  const clients: IUser[] = (await User.find({
    "client._id": { $in: client_ids },
  }, {
    "client.brand.name": 1, "client._id": 1,
  }));

  const clientMap = clients.reduce((acc, client) => {
    if (client.client) {
      acc[client.client._id] = client.client.brand?.name || '';
    }
    return acc;
  }, {} as { [key: string]: string });
  
  let metadata: { [item_id: string]: { status: "pending" | "good" | "error", clientName: string, productName: string} } = {};

  for (const item of previouslyScanned) {
    const clientName = clientMap[item.client._id];
    const productName = item.product?.name || "";

    if (item.expected_warehouse) {
      metadata[item._id] = { status: "error", clientName, productName };
    } else {
      metadata[item._id] = { status: "good", clientName, productName };
    }
  }

  for (const item of currentItems) {
    const clientName = clientMap[item.client._id];
    const productName = item.product?.name || "";

    if (item.status === "undergoing transfer") {
      metadata[item._id] = { status: "pending", clientName, productName };
    } else if (item.warehouse?._id === container.to_warehouse._id) {
      metadata[item._id] = { status: "good", clientName, productName };
    } else {
      metadata[item._id] = { status: "error", clientName, productName };
    }
  }

  return metadata;
};

export const filterOutLockedClientOrders = async (order_ids: string[]) => {
  const notLockedOrders = await Order.find({ _id: { $in: order_ids }, "client.lock_items": false }, "_id").lean();
  return notLockedOrders.map(or => or._id);
};

export const filterOutPrintedOrders = async (order_ids: string[], user_id: string) => {
  const notPrintedOrders = await Order.find({ _id: { $in: order_ids }, "printers.user_id": { $ne: user_id } }, "_id").lean();
  return notPrintedOrders.map(or => or._id);
};
