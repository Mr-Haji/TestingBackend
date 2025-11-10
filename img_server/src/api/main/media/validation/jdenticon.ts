import Joi from "joi";

const schema = Joi.object({
  value: Joi.string().required(),
  public_id: Joi.string().required(),
});

export const validateJdenticon = (data: any): Promise<{ value: string; public_id: string }> => {
  return schema.required().validateAsync(data);
};
