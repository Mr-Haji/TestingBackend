import { IAutoMessage } from "@defs/auto_message";
import { supportedPages, supportedStatuses } from "@modulesB/common/common";
import Joi from "joi";

export const validateCreateAutoMessage = (data: any): Promise<Pick<IAutoMessage, "text" | "media" | "target" | "active">> => {
  const schema = Joi.object({
    target: Joi.object({
      status: Joi.when("pages", {
        is: Joi.array().items(Joi.string().valid("/orders")).has("/orders"),
        then: Joi.string()
          .trim()
          .valid(...supportedStatuses)
          .required(),
        otherwise: Joi.forbidden(),
      }),
      category: Joi.string().required(),
      subcategories: Joi.array().items(Joi.string().trim()),
      pages: Joi.array().items(
        Joi.string()
          .trim()
          .valid(...supportedPages),
      ),
    }).required(),
    text: Joi.string().required(),
    media: Joi.alternatives().try(
      Joi.object({
        kind: Joi.string().valid("image", "audio").required(),
        link: Joi.string().required(),
      }),
      Joi.valid(null),
    ),
    active: Joi.boolean().default(false),
  });

  return schema.validateAsync(data);
};
