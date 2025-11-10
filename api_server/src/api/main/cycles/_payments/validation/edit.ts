import Joi from "joi";

const schema = Joi.object({
  status: Joi.string().trim().valid("fulfilled"),
});

export const validateEditPayment = async (data: any): Promise<{ status?: string }> => {
  return await schema.required().validateAsync(data);
};
