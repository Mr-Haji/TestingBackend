import Joi from "joi";

export const validateEndSessions = async (data: any): Promise<{ user_ids: string[] }> => {
  const schema = Joi.object({ user_ids: Joi.array().items(Joi.string()).required() });
  return await schema.required().validateAsync(data);
};
