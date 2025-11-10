import Joi from "joi";

const schema = Joi.object({
  ids: Joi.array().items(Joi.string().trim()).required(),
  seen: Joi.boolean().required(),
});

export const validateEditNotification = async (data: any): Promise<{ ids: string[]; seen: boolean }> => {
  return await schema.required().validateAsync(data);
};
