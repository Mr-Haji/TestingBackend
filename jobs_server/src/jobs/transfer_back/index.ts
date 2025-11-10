import { IItem } from "@defs/item";
import Item from "@models/Item";
import Product from "@models/Product";
import Run from "@models/Run";
import { ClientSession, startSession } from "mongoose";
import { createTransfer, getMainWarehouse, getDocumentClient } from "./utils";

export const createTransfersBack = async (manual?: boolean, from_warehouse_id?: string) => {
  const job_name = "transfer_back";
  const trigger = manual ? "manual" : "auto";
  let success = true;
  let session: ClientSession | undefined;
  let logs: string | undefined;

  console.log(`Job running: ${job_name}`);
  try {
    session = await startSession();
    session.startTransaction();
    const products = await Product.find({ transfer_back: true, deleted: { $ne: true } }).lean();
    const productIds = products.map(product => product._id);
    const mainWarehouse = await getMainWarehouse();

    const warehouse_id_filter: any = { $ne: mainWarehouse._id };

    if (from_warehouse_id) {
      warehouse_id_filter["$eq"] = from_warehouse_id;
    }

    const items = await Item.find({
      "product._id": { $in: productIds },
      "warehouse._id": warehouse_id_filter,
      status: "available",
      reserved_order: { $exists: false },
      reserved_transfer: { $exists: false },
    }).lean();

    // const itemsOfSameProductInCity: { product_id: string; city: string; client_id: string; items: IItem[] }[] = [];
    const itemsOfSameProductInWarehouse: {
      product_id: string;
      warehouse: { _id: string; city: string; name: string };
      client_id: string;
      items: IItem[];
    }[] = [];

    for (const item of items) {
      let index = itemsOfSameProductInWarehouse.findIndex(
        grp => grp.product_id === item.product._id && grp.warehouse._id === item.warehouse!._id
      );
      if (index === -1) {
        index =
          itemsOfSameProductInWarehouse.push({
            product_id: item.product._id,
            warehouse: { _id: item.warehouse!._id, name: item.warehouse!.name, city: item.warehouse!.city },
            client_id: item.client._id,
            items: [],
          }) - 1;
      }
      itemsOfSameProductInWarehouse[index].items.push(item);
    }

    for (const { product_id, warehouse, client_id, items } of itemsOfSameProductInWarehouse) {
      const client = await getDocumentClient(client_id);
      await createTransfer({ client, from_warehouse: warehouse, to_warehouse: mainWarehouse }, items, session);
    }

    // const client_transfers: { [client_id: string]: { client: DocumentClient; city_items: { [city: string]: IItem[] } } } = {};

    // for (const item of items) {
    //   client_transfers[item.client._id] ??= { client: item.client, city_items: {} };
    //   client_transfers[item.client._id].city_items[item.warehouse!.city] ??= [];
    //   client_transfers[item.client._id].city_items[item.warehouse!.city].push(item);
    // }
    // for (const { client, city_items } of Object.values(client_transfers)) {
    //   for (const [city, items] of Object.entries(city_items)) {
    //     await createTransfer(client, city, mainWarehouse.city, items, session);
    //   }
    // }
    await session.commitTransaction();
    logs = `transfer back created from ${from_warehouse_id ? `warehouse: ${from_warehouse_id}` : "all"}`;
  } catch (error: any) {
    success = false;
    logs = `${error}`;
  } finally {
    session?.endSession();
    await Run.create({ job_name, success, trigger, logs });
  }

  console.log(`Job successful: ${job_name}`);
};
