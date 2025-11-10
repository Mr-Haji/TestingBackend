import { IFees } from "@defs/fees";
import Joi from "joi";

const id = Joi.any()
  .optional()
  .custom((value, helpers) => undefined);

const cConditions = Joi.object({
  id,
  _id: id,
  target_city: Joi.string().trim().lowercase().empty(""),
  pack: Joi.string().trim().lowercase().required(),
  fee: Joi.number().required(),
}).min(2);

const pConditions = Joi.object({
  id,
  _id: id,
  warehouse_city: Joi.string().trim().lowercase().empty(""),
  target_city: Joi.string().trim().lowercase().empty(""),
  pack: Joi.string().trim().lowercase().required(),
  min_items: Joi.number().empty(""),
  max_items: Joi.number().empty(""),
  fee: Joi.number().required(),
}).min(2);

const oConditions = Joi.object({
  id,
  _id: id,
  warehouse_city: Joi.string().trim().lowercase().empty(""),
  pack: Joi.string().trim().lowercase().required(),
  target_city: Joi.string().trim().lowercase().empty(""),
  fee: Joi.number().required(),
}).min(2);

const tConditions = Joi.object({
  id,
  _id: id,
  from_city: Joi.string().trim().lowercase().empty(""),
  to_city: Joi.string().trim().lowercase().empty(""),
  pack: Joi.string().trim().lowercase().required(),
  per_item: Joi.boolean().default(false),
  min_items: Joi.number().empty(""),
  max_items: Joi.number().empty(""),
  fee: Joi.number().required(),
}).min(2);

const wConditions = Joi.object({
  id,
  _id: id,
  warehouse_city: Joi.string().trim().lowercase().empty(""),
  pack: Joi.string().trim().lowercase().required(),
  min_days: Joi.number().empty(""),
  max_days: Joi.number().empty(""),
  final: Joi.boolean().empty(""),
  fee: Joi.number().required(),
}).min(2);

const schema = Joi.object({
  name: Joi.string().lowercase().trim().required(),
  packs: Joi.array().items(Joi.string().lowercase().trim()).required(),
  //
  pickup: Joi.object({
    _default: Joi.number().default(0),
    conditions: Joi.array().items(pConditions).default([]),
  }).required(),
  //
  order: Joi.object({
    _default: Joi.number().default(0),
    conditions: Joi.array().items(oConditions).default([]),
  }).required(),
  //
  transfer: Joi.object({
    _default: Joi.number().default(0),
    conditions: Joi.array().items(tConditions).default([]),
  }).required(),
  //
  warehousing: Joi.object({
    _default: Joi.number().default(0),
    conditions: Joi.array().items(wConditions).default([]),
  }).required(),
  //
  refusal: Joi.object({
    _default: Joi.number().default(0),
    conditions: Joi.array().items(cConditions).default([]),
  }).required(),
});

export const validateFees = async (data: any) => {
  return (await schema.required().validateAsync(data)) as Omit<IFees, "_id" | "active" | "timestamps">;
};
