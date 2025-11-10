import { dateValidator, phoneValidator } from "@config/utils/misc";
import Joi from "joi";

export const validateAddPurge = async (
  data: any,
  role: string
): Promise<{
  client_id?: string;
  items?: string[];
  description?: string;
  kind?: string;
  target?: { name: string; phone: string; city: string; address: string };
  items_count?: number;
  desired_date?: string;
  show_client?: boolean;
}> => {
  const schema = getSchema(role);
  return await schema.required().validateAsync(data);
};

function getSchema(role: string) {
  if (role === "warehouse") {
    return Joi.object({
      description: Joi.string().empty(""),
      client_id: Joi.string().trim().required(),
      items: Joi.array().items(Joi.string().trim()).min(1).max(500).required(),
      show_client: Joi.boolean(),
    });
  } else if (role === "client") {
    return Joi.object({
      kind: Joi.string().required().valid("onsite", "delivered"),
      target: Joi.object({
        name: Joi.string().trim().required(),
        phone: Joi.string().trim().custom(phoneValidator).required(),
        city: Joi.string().trim().lowercase().required(),
        address: Joi.string().trim().required(),
      }).when("kind", { is: "delivered", then: Joi.required(), otherwise: Joi.forbidden() }),
      description: Joi.string().empty(""),
      desired_date: Joi.string().trim().custom(dateValidator).empty(""),
    });
  } else {
    throw new Error(`${role} not allowed to create return`);
  }
}
