import { productQuantityValidator } from "@config/utils/misc";
import Joi from "joi";

export const validateAddItem = async (
  data: any,
  role: string
): Promise<{
  products: Array<{
    product_id: string;
    quantity: number;
  }>;
  client_id?: string;
  pickup?: boolean;
}> => {
  const schema = getSchema(role);
  return schema.required().validateAsync(data);
};

function getSchema(role: string) {
  return Joi.object({
    products: Joi.array()
      .items(
        Joi.object({
          product_id: Joi.string().trim().required(),
          quantity: Joi.number().required(),
        })
      )
      .min(1)
      .custom(productQuantityValidator)
      .required(),
    client_id: role !== "warehouse" ? Joi.forbidden() : Joi.string().trim().required(),
    pickup: role !== "warehouse" ? Joi.forbidden() : Joi.boolean(),
  });
}
