import { StickerSlot } from "@defs/utils";
import Joi from "joi";

const schema = Joi.object({
  slots: Joi.array().items(Joi.string().allow(null)).min(1).required(),
});

export const validateCreateStickers = (data: any): Promise<{ slots: StickerSlot[] }> => {
  return schema.required().validateAsync(data);
};
