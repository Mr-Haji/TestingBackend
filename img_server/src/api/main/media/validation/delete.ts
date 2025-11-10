import Joi from "joi";

const schema = Joi.object({
  public_id: Joi.string().required(),
});

export const validateDeleteImage = (data: any): Promise<{ public_id: string }> => {
  return schema.required().validateAsync(data);
};
