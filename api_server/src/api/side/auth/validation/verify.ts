import Joi from "joi";

export const validateVerifyCode = async (data: any): Promise<{ phone: string; code: string }> => {
  const schema = Joi.object({
    phone: Joi.string().trim().required(),
    code: Joi.string().required(),
  });
  return schema.required().validateAsync(data);
};

export const validateGetCode = async (data: any): Promise<{ phone: string }> => {
  const schema = Joi.object({
    phone: Joi.string().trim().required(),
  });
  return schema.required().validateAsync(data);
};
