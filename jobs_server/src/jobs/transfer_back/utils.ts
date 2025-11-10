import { IItem, ItemTransfer } from "@defs/item";
import { ITransfer, TRANSFER_API_VERSION } from "@defs/transfer";
import { DocumentClient, ListItem } from "@defs/utils";
import Item from "@models/Item";
import Transfer from "@models/Transfer";
import User from "@models/User";
import { ClientSession } from "mongoose";
import assert from "assert";

export const getMainWarehouse = async () => {
  const user = await User.findOne(
    { role: "warehouse", isMainUser: true, "warehouse.main": true },
    "warehouse._id warehouse.city warehouse.name"
  ).lean();
  if (!user) throw new Error("No main warehouse");
  return { _id: user.warehouse!._id, city: user.warehouse!.city, name: user.warehouse!.name };
};

export const createTransfer = async (
  data: {
    client: DocumentClient;
    from_warehouse: ITransfer["from_warehouse"];
    to_warehouse: ITransfer["to_warehouse"];
  },
  items: IItem[],
  session: ClientSession
) => {
  const products: ITransfer["products"] = [];
  const reserved_items: ListItem[] = [];
  for (const item of items) {
    let index = products.findIndex(product => product.product._id === item.product._id);
    if (index === -1) {
      const newLength = products.push({
        product: { _id: item.product._id, name: item.product.name, image: item.product.image },
        quantity: 0,
      });
      index = newLength - 1;
    }
    products[index].quantity += 1;
    reserved_items.push({ _id: item._id, product: { _id: item.product._id } });
  }

  const transfer = new Transfer({
    client: data.client,
    status: "pending",
    from_city: data.from_warehouse.city,
    from_warehouse: data.from_warehouse,
    to_city: data.to_warehouse.city,
    to_warehouse: data.to_warehouse,
    products,
    reserved_items,
    reserved: true,
    created_by: "auto",
    api_version: TRANSFER_API_VERSION,
  });
  await transfer.save({ session });
  await reserveTransferItems(
    reserved_items,
    { _id: transfer._id, from_city: transfer.from_city, to_city: transfer.to_city },
    session
  );
  console.log(`transfer ${transfer._id} created`);
};
export const createTransferOld = async (
  client: DocumentClient,
  from_city: string,
  to_city: string,
  items: IItem[],
  session: ClientSession
) => {
  const products: ITransfer["products"] = [];
  const reserved_items: ListItem[] = [];
  for (const item of items) {
    let index = products.findIndex(product => product.product._id === item.product._id);
    if (index === -1) {
      const newLength = products.push({
        product: { _id: item.product._id, name: item.product.name, image: item.product.image },
        quantity: 0,
      });
      index = newLength - 1;
    }
    products[index].quantity += 1;
    reserved_items.push({ _id: item._id, product: { _id: item.product._id } });
  }

  const transfer = new Transfer({
    client,
    status: "pending",
    from_city,
    to_city,
    products,
    reserved_items,
    reserved: true,
    created_by: "auto",
    api_version: TRANSFER_API_VERSION,
  });
  await transfer.save({ session });
  await reserveTransferItems(
    reserved_items,
    { _id: transfer._id, from_city: transfer.from_city, to_city: transfer.to_city },
    session
  );
  console.log(`transfer ${transfer._id} created`);
};

async function reserveTransferItems(items: ListItem[], transfer: ItemTransfer, session: ClientSession) {
  const { n, nModified, ok } = await Item.updateMany(
    { _id: { $in: items.map(it => it._id) } },
    { $set: { reserved_transfer: transfer } },
    { session }
  );
  // check
}

// copied from api
export const getDocumentClient = async (id: string): Promise<DocumentClient> => {
  const user = await User.findOne({ role: "client", "client._id": id }).lean();

  assert(!!user, `client user ${id} exists`);

  return {
    _id: user.client!._id,
    brand: user.client!.brand,
    user: { _id: user._id, name: user.name, phone: user.phone },
    pack: user.client!.pack,
  };
};
