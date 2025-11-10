import ClientError from "@linked/errors/ClientError";
import { reqUser } from "@defs/request";
import Product from "@models/Product";
import { ClientSession } from "mongoose";
import { ensureNoItems, ensureNoOrders } from "../utils";

export const delProduct = async (id: string, user: reqUser, session: ClientSession) => {
  const product = await Product.findOne({ _id: id });
  if (!product) {
    throw new ClientError("product does not exist", "produit introuvable");
  }

  await ensureNoItems(id, session);
  await ensureNoOrders(id);

  product.deleted = true;

  return await product.save({ session });
};
