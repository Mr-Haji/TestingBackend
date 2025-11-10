import ClientError from "@linked/errors/ClientError";
import Product from "@models/Product";
import Item from "@models/Item";
import { FilterQuery } from "mongoose";
import { IItem } from "@defs/item";

export const getInputProducts = async (query: { [key: string]: string }) => {
  let { client_id, order_city, transfer_city } = query;
  if (!client_id) {
    throw new ClientError(`client_id not provided`, `client_id non fourni`);
  }
  const products = await Product.find({ "client._id": client_id, deleted: { $ne: true } }, "name").lean();

  let itemsFilter: FilterQuery<IItem> = {
    "product._id": { $in: products.map(p => p._id) },
    reserved_order: { $exists: false },
    reserved_transfer: { $exists: false },
    status: "available",
  };

  if (order_city) {
    order_city = order_city.toLowerCase();
    itemsFilter["warehouse.working_cities"] = order_city;
  }

  if (transfer_city) {
    transfer_city = transfer_city.toLowerCase();
    itemsFilter["warehouse.working_cities"] = transfer_city;
  }

  const items: any = await Item.find(itemsFilter, "product._id").lean();

  return products.map(product => {
    const free = items.reduce((sum: number, it: any) => {
      if (it.product._id === product._id) sum++;
      return sum;
    }, 0);

    return { ...product, free };
  });
};
