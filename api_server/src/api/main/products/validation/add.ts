import { IProduct } from "@defs/product";
import Joi from "joi";

export const validateAddProduct = async (
  data: any,
  role: string
): Promise<Pick<IProduct, "name" | "price" | "image" | "transfer_back" | "refr"> & { client_id?: string }> => {
  const schema = getSchema(role);
  return await schema.required().validateAsync(data);
};

function getSchema(role: string) {
  return Joi.object({
    name: Joi.string().trim().min(2).required().max(14),
    price: Joi.number().min(0),
    sku: Joi.any().custom((value, helpers) => undefined),
    image: Joi.string().trim(),
    refr: Joi.string().trim(),
    client_id: role === "client" ? Joi.forbidden() : Joi.string().required(),
    transfer_back: Joi.boolean(),
  });
}
