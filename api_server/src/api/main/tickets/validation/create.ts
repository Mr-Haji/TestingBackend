import Joi from "joi";

type payload = { title: string };

export const validateCreateTicket = (data: any): Promise<payload> => {
  const schema = Joi.object({ title: Joi.string().trim().lowercase().required() }).required();
  return schema.validateAsync(data);
};
