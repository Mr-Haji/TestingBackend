import ClientError from "@linked/errors/ClientError";
import { dotify, randomString } from "@config/utils/misc";
import { IItem, itemSchema } from "@defs/item";
import { IProduct } from "@defs/product";
import Item from "@models/Item";
import Order from "@models/Order";
import Product from "@models/Product";
import User from "@models/User";
import { ClientSession } from "mongoose";

export const ensureProductNameUnique = async (product_name: string, client_id: string, refr = "") => {
  const idizedName = idizeProductName(product_name, refr);
  const product = await Product.findOne({ "client._id": client_id, $or: [{ _id: idizedName }, { id_name: idizedName }] }); // let different clients have same product name
  if (!product) return;
  if (product.deleted) return product;
  // product name must be unique
  throw new ClientError(`product name already used`, `le nom de produit est déjà utilisé`);
};

export const idizeProductName = (product_name: string, refr = ""): string => {
  if (refr) product_name += `_${refr}`;
  return product_name.replace(/\s/g, "").toLowerCase();
};

export const updateProductItems = async (product_id: string, changes: any, session: ClientSession) => {
  const fmtChange: any = dotify({ product: changes });
  await Item.updateMany({ "product._id": product_id }, { $set: fmtChange }, { session });
};

export const ensureNoItems = async (product_id: string, session: ClientSession) => {
  const exists = await Item.exists({
    "product._id": product_id,
    // @ts-ignore
    status: { $nin: ["awaiting pickup", "returned", "delivered"] },
  });
  if (exists) throw new ClientError("product has items in use", "le produit a des articles en cours d'utilisation");
  const { ok } = await Item.deleteMany({ "product._id": product_id, status: "awaiting pickup" }, { session });
  if (!ok) throw new Error(`failed to delete items`);
};

export const ensureNoOrders = async (product_id: string) => {
  const exists = await Order.exists({
    "products.product._id": product_id,
    // @ts-ignore
    status: { $nin: ["cancelled", "fulfilled"] },
    deleted: { $ne: true },
  });
  if (!exists) return;
  throw new ClientError(`Product used in orders`, `le produit est utilisé dans des commandes`);
};

export const getProductClient = async (client_id: string): Promise<IProduct["client"]> => {
  const user = await User.findOne({ "client._id": client_id }, "brand").lean();
  if (!user) throw new ClientError(`client ${client_id} not found`, `client ${client_id} introuvable`);
  return { _id: user.client!._id, brand: user.client!.brand };
};
