import Joi from "joi";

export const validateGetPdf = (data: any): Promise<{ html: string; options?: { width?: number; height?: number } }> => {
  const schema = Joi.object({
    html: Joi.string().required(),
    options: Joi.object({ width: Joi.string(), height: Joi.string() }),
  });
  return schema.validateAsync(data);
};
