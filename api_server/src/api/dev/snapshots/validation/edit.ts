import Joi from "joi";

const schema = Joi.object({
  description: Joi.string().allow(""),
  isDefault: Joi.boolean(),
});

export const validateEditSnapshot = async (data: any): Promise<{ description?: string; isDefault?: boolean }> => {
  return schema.validateAsync(data);
};
