import Joi from "joi";
import { IAutoSMS } from "../../../../config/linked/types/auto_sms";

export const validateCreateSms = (data: any): Promise<Omit<IAutoSMS, "client" | "_id">> => {
  const schema = Joi.object({
    model: Joi.string().valid("orders").required(),
    status: Joi.string().required(),
    content: Joi.string().required(),
    active: Joi.boolean().default(true),
  });

  return schema.validateAsync(data);
};
