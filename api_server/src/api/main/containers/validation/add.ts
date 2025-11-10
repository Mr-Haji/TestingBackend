import Joi from "joi";

const schema = Joi.object({
  to_warehouse_id: Joi.string().trim(),
  to_warehouse_city: Joi.string().trim(),
}).xor("to_warehouse_id", "to_warehouse_city");

export const validateAddContainer = async (data: any): Promise<{ to_warehouse_id?: string; to_warehouse_city?: string }> => {
  return schema.required().validateAsync(data);
};
