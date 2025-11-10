import Joi from "joi";

export const validateGetOrderUpdates = async (data: any): Promise<{ order_ids: string[]; fields: string[] }> => {
  const schema = Joi.object({
    order_ids: Joi.array().items(Joi.string().trim()).min(1).required(),
    fields: Joi.array().items(Joi.string().trim()).default(["status"]),
  });

  return schema.validateAsync(data);
};
