import { OrderSlot } from "@defs/utils";
import Joi from "joi";

export const validateOrderStickers = (data: any): Promise<{ slots: OrderSlot[]; gridType?: string; variant?: string }> => {
  const schema = Joi.object({
    slots: Joi.array()
      .items(Joi.object({ order_id: Joi.string().required(), items: Joi.array().items(Joi.string()) }).allow(null))
      .min(1)
      .required(),
    gridType: Joi.string().valid("a4", "4x4", "single").default("a4"),
    variant: Joi.string(),
  });

  return schema.required().validateAsync(data);
};
