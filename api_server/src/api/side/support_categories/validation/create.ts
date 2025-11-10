import { ISupportCategory } from "@defs/support_category";
import { supportedPages } from "@modulesB/common/common";
import Joi from "joi";

export const validateCreateSupportCategory = (
  data: any
): Promise<Pick<ISupportCategory, "category" | "sub_categories" | "target" | "active">> => {
  const schema = Joi.object({
    target: Joi.object({
      user_roles: Joi.array().items(
        Joi.string().trim().valid("client", "deliverer", "warehouse", "followup", "commercial", "admin")
      ),
      pages: Joi.array().items(
        Joi.string()
          .trim()
          .valid(...supportedPages)
      ),
    }).required(),
    category: Joi.string().required(),
    sub_categories: Joi.array().items(Joi.string().trim()),
    active: Joi.boolean().default(false),
  });

  return schema.validateAsync(data);
};
