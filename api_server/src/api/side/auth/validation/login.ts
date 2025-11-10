import { IUser } from "@defs/user";
import Joi from "joi";

export const validateLogin = async (
  data: any,
  isFather: boolean
): Promise<{ password: string; phone?: string; email?: string }> => {
  const schema = getSchema(isFather);
  return await schema.required().validateAsync(data);
};

function getSchema(isFather: boolean) {
  if (isFather) {
    return Joi.object({
      email: Joi.string().trim().email().lowercase(),
      phone: Joi.string(),
    }).xor("email", "phone");
  }
  return Joi.object({
    email: Joi.string().trim().email().lowercase(),
    phone: Joi.string().trim(),
    password: Joi.string().required(),
  }).xor("email", "phone");
}
