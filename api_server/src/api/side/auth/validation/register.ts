import Joi from "joi";
import { IUser } from "@defs/user";
import { phoneValidator } from "@config/utils/misc";
import { IClient } from "@defs/client";

const schema = Joi.object({
  // User
  name: Joi.string().trim().required(),
  // email: Joi.string().lowercase().email().required(),
  password: Joi.string().min(6).required(), // add regex
  phone: Joi.string().trim().custom(phoneValidator).required(),
  // Client
  client: Joi.object({
    location: Joi.object({
      city: Joi.string().trim().lowercase().required(),
      // address: Joi.string().lowercase().required(),
    }).required(),
  }).required(),
  //
  referrer_id: Joi.string(),
});

export const validateRegister = async (
  data: any
): Promise<
  Pick<IUser & { role: "client" }, "name" | "phone" | "password"> & {
    client: { location: { city: string } };
    referrer_id?: string;
  }
> => {
  return schema.required().validateAsync(data);
};
