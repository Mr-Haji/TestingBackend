import ClientError from "@linked/errors/ClientError";
import { clearImage, useImage } from "@config/utils/image";
import { reqUser } from "@defs/request";
import Product from "@models/Product";
import { ClientSession } from "mongoose";
import { updateProductItems } from "../utils";
import { validateEditProduct } from "../validation/edit";

export const editProduct = async (id: string, data: any, user: reqUser, session: ClientSession) => {
  const product = await Product.findOne({ _id: id });
  if (!product) throw new ClientError(`product ${id} does not exist`, `product ${id} introuvable`);

  const fields = await validateEditProduct(data);
  let old_image;

  if (fields.image) {
    if (product.image) old_image = product.image;
    product.image = await useImage(fields.image, "prod", user._id);
  }

  if (typeof fields.transfer_back === "boolean") {
    if (user.role === "client" && user.client?.pack?.startsWith("stockage")) {
      product.transfer_back = fields.transfer_back;
    } else if (user.role !== "client") {
      product.transfer_back = fields.transfer_back;
    }
  }

  if (typeof fields.price === "number") {
    product.price = fields.price;
  }

  if (old_image) clearImage(old_image).catch(console.log);
  if (Object.keys(fields).length > 0) {
    await product.save({ session });
    if (fields.image) {
      await updateProductItems(product._id, { image: fields.image }, session);
    }
  }
  return product;
};
