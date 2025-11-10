import Joi from "joi";

const schema = Joi.object({
  label: Joi.string().optional(),
});

export const validateCreateKey = async (data: any): Promise<{ label?: string }> => await schema.required().validateAsync(data);
