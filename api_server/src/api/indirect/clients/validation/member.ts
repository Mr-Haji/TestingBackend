import { phoneValidator } from "@config/utils/misc";
import { IClientUser } from "@defs/user";
import Joi from "joi";

export const validateAddMember = (
  data: any
): Promise<{ name: string; phone: string; team_options: IClientUser["team_options"]; password: string }> => {
  const schema = Joi.object({
    name: Joi.string().trim().required(),
    phone: Joi.string().trim().required().custom(phoneValidator),
    password: Joi.string().required(),
    team_options: Joi.object({
      orders: Joi.boolean(),
      pickups: Joi.boolean(),
      transfers: Joi.boolean(),
      cycles: Joi.boolean(),
      purges: Joi.boolean(),
    }).default({ orders: true, pickups: true, transfers: true }),
  }).required();

  return schema.validateAsync(data);
};

export const validateEditMember = (
  data: any
): Promise<{ name?: string; phone?: string; team_options: IClientUser["team_options"]; password?: string }> => {
  const schema = Joi.object({
    name: Joi.string(),
    phone: Joi.string().trim().custom(phoneValidator),
    password: Joi.string(),
    team_options: Joi.object({
      orders: Joi.boolean(),
      pickups: Joi.boolean(),
      transfers: Joi.boolean(),
      cycles: Joi.boolean(),
      purges: Joi.boolean(),
    }),
  }).required();

  return schema.validateAsync(data);
};
