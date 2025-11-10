import { productQuantityValidator } from "@config/utils/misc";
import Joi from "joi";

export const validateAddTransfer = async (
  data: any,
  role: string
): Promise<{
  from_city?: string;
  from_warehouse?: string;
  to_city?: string;
  to_warehouse?: string;
  comment?: string;
  products: { product_id: string; quantity: number }[];
  locked_items?: boolean;
}> => {
  const schema = getSchema(role);
  return schema.required().validateAsync(data);
};

function getSchema(role: string) {
  let schema = Joi.object({
    from_city: role === "warehouse" ? Joi.forbidden() : Joi.string().trim(),
    from_warehouse: role === "warehouse" ? Joi.forbidden() : Joi.string().trim(),
    to_city: Joi.string().trim(),
    to_warehouse: Joi.string().trim(),
    comment: Joi.string().trim(),
    products: Joi.array()
      .items(
        Joi.object({
          product_id: Joi.string().trim().required(),
          quantity: Joi.number().required().min(1),
        })
      )
      .min(1)
      .unique("product_id")
      .custom(productQuantityValidator)
      .required(),
    locked_items: Joi.boolean(),
  }).xor("to_city", "to_warehouse");

  if (role !== "warehouse") {
    return schema.xor("from_city", "from_warehouse");
  }

  return schema;
}
