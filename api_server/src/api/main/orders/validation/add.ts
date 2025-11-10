import { dateValidator, phoneValidator, productQuantityValidator } from "@config/utils/misc";
import { IOrder } from "@defs/order";
import Joi from "joi";

export const validateAddOrder = async (
  data: any,
  lock_items?: boolean
): Promise<
  Pick<IOrder, "cost" | "desired_date" | "openable" | "variableProducts"> & {
    target: Omit<IOrder["target"], "zone">;
    products: { product_id: string; quantity: number }[];
    comment?: string;
    status?: "draft" | "pending";
    forceProducts?: boolean;
    confirm_text?: string;
    replacing_order_id?: string;
  }
> => {
  const schema = Joi.object({
    cost: Joi.number().required().min(0).max(4000),
    comment: Joi.string().trim().allow(""),
    desired_date: Joi.string().trim().custom(dateValidator).empty(""),
    openable: Joi.boolean(),
    products: Joi.array()
      .items(
        Joi.object({
          product_id: Joi.string().required(),
          quantity: Joi.number()
            .required()
            .min(1)
            .max(lock_items ? 1 : 99),
          refr: Joi.string().trim(),
        })
      )
      .min(1)
      .max(lock_items ? 1 : 99)
      .unique("product_id")
      .custom(productQuantityValidator)
      .required(),
    target: Joi.object({
      name: Joi.string().trim().required(),
      phone: Joi.custom(phoneValidator),
      city: Joi.string().trim().required().lowercase(),
      address: Joi.string().trim().required(),
    }).required(),
    status: Joi.string().trim().valid("draft", "pending", ""),
    variableProducts: Joi.custom((value, helpers) => undefined),
    forceProducts: Joi.boolean(),
    confirm_text: Joi.string(),
    replacing_order_id: Joi.string(),
  });
  return await schema.required().validateAsync(data);
};
