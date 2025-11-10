import { IAutoMessage } from "@defs/auto_message";
import { supportedPages, supportedStatuses } from "@modulesB/common/common";
import Joi from "joi";

export const validateEditAutoMessage = (
  data: any,
): Promise<Partial<Pick<IAutoMessage, "text" | "media" | "target" | "active">>> => {
  const schema = Joi.object({
    target: Joi.object({
      status: Joi.when("pages", {
        is: Joi.array().items(Joi.string().valid("/orders")).has("/orders"),
        then: Joi.string()
          .trim()
          .valid(...supportedStatuses),
        otherwise: Joi.forbidden(),
      }),
      category: Joi.string(),
      subcategories: Joi.array().items(Joi.string().trim()),
      pages: Joi.array().items(
        Joi.string()
          .trim()
          .valid(...supportedPages),
      ),
    }),
    text: Joi.string(),
    active: Joi.boolean(),
    media: Joi.alternatives().try(
      Joi.object({
        kind: Joi.string().valid("image", "audio").required(),
        link: Joi.string().required(),
      }),
      Joi.valid(null),
    ),
  }).required();

  return schema.validateAsync(data);
};
