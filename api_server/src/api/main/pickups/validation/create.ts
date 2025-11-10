import { dateValidator, phoneValidator } from "@config/utils/misc";
import Joi from "joi";

export const validateAddPickup = async (data: any, role: string) => {
  const schema = getSchema(role);
  return await schema.required().validateAsync(data);
};

function getSchema(role: string) {
  if (role === "warehouse") {
    return Joi.object({
      client_id: Joi.string().trim().required(),
      items: Joi.array().items(Joi.string().trim()).min(1).max(500).required(),
      desired_date: Joi.string().trim().custom(dateValidator).empty(""),
      needs_packaging: Joi.boolean(),
      packaging_type: Joi.string()
        .trim()
        .empty("")
        .when("needs_packaging", { is: true, then: Joi.required(), otherwise: Joi.forbidden() }),
      comment: Joi.string().trim().empty(""),
    });
  }

  if (role === "client") {
    return Joi.object({
      target: Joi.object({
        name: Joi.string().trim().required(),
        phone: Joi.string().trim().custom(phoneValidator).required(),
        city: Joi.string().trim().lowercase().required(),
        address: Joi.string().trim().required(),
      }).required(),
      desired_date: Joi.string().trim().custom(dateValidator).empty(""),
      items_count: Joi.number().min(1).empty(""),
      needs_packaging: Joi.boolean(),
      comment: Joi.string().trim().empty(""),
    });
  }

  throw new Error(`Unexpected role creating pickup: ${role}`);
}
