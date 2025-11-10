import Joi from "joi";

type PhoneOrEmail = { phone: string } | { email: string };
export const validateRequestToken = async (data: any): Promise<PhoneOrEmail> => {
  const schema = Joi.object({
    phone: Joi.string().trim(),
    email: Joi.string().trim(),
  }).xor("phone", "email");

  return schema.required().validateAsync(data);
};

export const validateResetPassword = async (data: any): Promise<{ token: string; password: string } & PhoneOrEmail> => {
  const schema = Joi.object({
    token: Joi.string().required().trim(),
    password: Joi.string().required(),
    phone: Joi.string().trim(),
    email: Joi.string().trim(),
  }).xor("phone", "email");

  return schema.required().validateAsync(data);
};
