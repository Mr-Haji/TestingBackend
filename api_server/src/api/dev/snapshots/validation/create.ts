import Joi from "joi";

const schema = Joi.object({
  filename: Joi.string().empty(""),
  description: Joi.string().empty(""),
  file: Joi.any(),
  fromProduction: process.env.APP_ENV === "staging" ? Joi.boolean() : Joi.valid(false),
  isDefault: Joi.boolean(),
}).oxor("file", "fromProduction");

export const validateCreateSnapshot = async (
  data: any
): Promise<{ filename?: string; description?: string; file?: any; isDefault?: boolean; fromProduction?: boolean }> => {
  return await schema.required().validateAsync(data);
};
