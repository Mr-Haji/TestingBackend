import Joi from "joi";
import { IAutoSMS } from "../../../../config/linked/types/auto_sms";

export const validateEditSms = (data: any): Promise<Partial<Omit<IAutoSMS, "client" | "_id">>> => {
  const schema = Joi.object({
    model: Joi.string().valid("orders"),
    status: Joi.string(),
    content: Joi.string(),
    active: Joi.boolean(),
  });

  return schema.validateAsync(data);
};
