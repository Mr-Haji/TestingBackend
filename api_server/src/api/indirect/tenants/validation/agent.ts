import { phoneValidator } from "@config/utils/misc";
import Joi from "joi";

export const validateAddAgent = (data: any): Promise<{ name: string; phone: string; role: string; password: string }> => {
  const schema = Joi.object({
    name: Joi.string().trim().required(),
    phone: Joi.string().trim().required().custom(phoneValidator),
    password: Joi.string().required(),
    role: Joi.string().valid("followup", "commercial").required(),
  }).required();

  return schema.validateAsync(data);
};

export const validateEditAgent = (data: any): Promise<{ name?: string; phone?: string; password?: string }> => {
  const schema = Joi.object({
    name: Joi.string(),
    phone: Joi.string().trim().custom(phoneValidator),
    password: Joi.string(),
  }).required();

  return schema.validateAsync(data);
};
