import { IBanner } from "@defs/banner";
import Joi from "joi";

export const validateEditBanner = (data: any): Promise<Partial<Pick<IBanner, "target" | "active" | "text">>> => {
  const schema = Joi.object({
    target: Joi.object({
      page_paths: Joi.array().items(Joi.string().trim()),
      user_ids: Joi.array().items(Joi.string().trim()),
      user_roles: Joi.array().items(
        Joi.string().trim().valid("client", "deliverer", "warehouse", "followup", "commercial", "admin")
      ),
    }),
    text: Joi.string(),
    active: Joi.boolean(),
  }).required();

  return schema.validateAsync(data);
};
