import { IProduct } from "@defs/product";
import Joi from "joi";

const schema = Joi.object({
  price: Joi.number().min(0),
  image: Joi.string().trim(),
  transfer_back: Joi.boolean(),
});

export const validateEditProduct = async (data: any): Promise<Partial<Pick<IProduct, "image" | "price" | "transfer_back">>> => {
  return schema.required().validateAsync(data);
};
