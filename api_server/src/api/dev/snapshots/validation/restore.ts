import Joi from "joi";

const schema = Joi.object({
  _id: Joi.string().empty(""),
  filename: Joi.string().empty(""),
}).xor("_id", "filename");

export const validateRestoreSnapshot = async (data: any): Promise<{ _id?: string; filename?: string }> => {
  return await schema.required().validateAsync(data);
};
