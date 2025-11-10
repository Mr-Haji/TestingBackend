import { ICity } from "@defs/city";
import Joi from "joi";

const schema = Joi.object({
  cities: Joi.array()
    .items(
      Joi.object({
        _id: Joi.string().trim(),
        name: Joi.string().trim().lowercase().required(),
        active: Joi.boolean(),
        __v: Joi.any().custom(() => undefined),
      })
    )
    .required(),
});

export const validateSetCities = (data: any): Promise<{ cities: ICity[] }> => {
  return schema.required().validateAsync(data);
};
