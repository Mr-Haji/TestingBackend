import Joi from "joi";

export const validateSeeMessages = async (data: any): Promise<{ messages: string[] }> => {
  const schema = Joi.object({ messages: Joi.array().items(Joi.string().trim()).required() });
  return await schema.required().validateAsync(data);
};
