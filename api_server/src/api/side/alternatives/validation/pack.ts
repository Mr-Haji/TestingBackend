import Joi from "joi";

export const validatePackChange = (data: any) => {
  const schema = Joi.object({
    from_pack: Joi.string().required(),
    to_pack: Joi.string().required(),
  }).required();
  return schema.validateAsync(data);
};
