import Joi from "joi";

const schema = Joi.object({
  name: Joi.string().trim().lowercase(),
  names: Joi.array().items(Joi.string().trim().lowercase()),
}).xor("name", "names");

export const validateAddCity = (data: any) => {
  return schema.required().validateAsync(data) as Promise<{ names?: string[]; name?: string }>;
};
