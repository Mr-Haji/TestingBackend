import { IIncident } from "@defs/incident";
import Joi from "joi";

const schema = Joi.object({
  message: Joi.string(),
  full_error: Joi.string(),
  url: Joi.string(),
});

export const validateAddIncident = async (data: any): Promise<Partial<IIncident>> => {
  return await schema.required().validateAsync(data);
};
