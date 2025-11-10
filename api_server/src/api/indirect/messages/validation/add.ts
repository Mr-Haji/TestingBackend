import Joi from "joi";

const schema = Joi.object({
  internal: Joi.boolean().default(false),
  text: Joi.string().trim().required(),
  category: Joi.string().trim(),
  sub_category: Joi.string().trim(),
  media: Joi.object({ kind: Joi.string().required().valid("image", "audio"), link: Joi.string().required() }),
});

export const validateAddMessage = async (
  data: any,
): Promise<{
  text: string;
  internal: boolean;
  markAsDone: boolean;
  thumbs: string;
  category?: string;
  sub_category?: string;
  media?: { kind: string; link: string };
}> => {
  return await schema.required().validateAsync(data);
};
