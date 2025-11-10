import Joi from "joi";

const schema = Joi.object({
  public_id: Joi.string().required(),
  to_public_id: Joi.string().required(),
});

export const validateMoveImage = (data: any): Promise<{ to_public_id: string; public_id: string }> => {
  return schema.required().validateAsync(data);
};
