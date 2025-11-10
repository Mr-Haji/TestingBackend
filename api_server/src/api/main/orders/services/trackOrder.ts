import ClientError from "@linked/errors/ClientError";
import { phoneValidator } from "@config/utils/misc";
import Order from "@models/Order";
import Joi from "joi";

export const trackOrder = async (phone: string) => {
  const { error } = Joi.string().trim().custom(phoneValidator).required().validate(phone);
  if (error) {
    throw new ClientError("Phone number is not valid", "phone");
  }

  const orders = await Order.find({ "target.phone": phone, status: { $ne: "fulfilled" } })
    .sort("-timestamps.created")
    .limit(1);

  return orders[0];
};
