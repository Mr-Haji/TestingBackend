import { useImage } from "@config/utils/image";
import { IProduct, PRODUCT_API_VERSION } from "@defs/product";
import { reqUser } from "@defs/request";
import Product from "@models/Product";
import { ClientSession, Document } from "mongoose";
import { ensureProductNameUnique, getProductClient, idizeProductName } from "../utils";
import { validateAddProduct } from "../validation/add";

export const addProduct = async (data: any, user: reqUser, session?: ClientSession) => {
  const fields = await validateAddProduct(data, user.role);
  let client: IProduct["client"] | undefined;
  let product: (IProduct & Document) | undefined;

  if (user.role === "client") {
    client = { _id: user.client._id, brand: user.client.brand };
  } else {
    client = await getProductClient(fields.client_id!);
  }

  if (!client) throw new Error(`client account not found. [crit]`);

  const deleted_product = await ensureProductNameUnique(fields.name, client._id, fields.refr);

  if (deleted_product) {
    product = deleted_product;
    if (product._id !== idizeProductName(fields.name, fields.refr)) {
      product.name = fields.name;
    }
    product.deleted = false;
    product.price = fields.price ?? product.price;
  }

  if (!deleted_product) {
    product = new Product({
      id_name: idizeProductName(fields.name, fields.refr),
      name: fields.name,
      price: fields.price ?? 250,
      client,
      api_version: PRODUCT_API_VERSION,
      refr: fields.refr,
    });
  }

  if (!product) throw new Error("product not found. [crit]");

  if (typeof fields.transfer_back === "boolean" && user.client?.pack?.startsWith("stockage")) {
    product.transfer_back = fields.transfer_back;
  }

  // if (fields.image) {
  //   product.image = await useImage(fields.image, "prod", user._id);
  // }

  await product.save({ session });
  return product;
};
