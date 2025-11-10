import { IFees } from "@defs/fees";
import Joi from "joi";

const id = Joi.any()
  .optional()
  .custom((value, helpers) => undefined);

const cConditions = Joi.object({
  id: id,
  _id: id,
  pack: Joi.string().trim().lowercase().empty(""),
  target_city: Joi.string().trim().lowercase().empty(""),
  fee: Joi.number().required(),
}).min(2);

const pConditions = Joi.object({
  id: id,
  _id: id,
  pack: Joi.string().trim().lowercase().empty(""),
  warehouse_city: Joi.string().trim().lowercase().empty(""),
  target_city: Joi.string().trim().lowercase().empty(""),
  min_items: Joi.number().empty(""),
  max_items: Joi.number().empty(""),
  fee: Joi.number().required(),
}).min(2);

const oConditions = Joi.object({
  id: id,
  _id: id,
  pack: Joi.string().trim().lowercase().empty(""),
  warehouse_city: Joi.string().trim().lowercase().empty(""),
  target_city: Joi.string().trim().lowercase().empty(""),
  fee: Joi.number().required(),
}).min(2);

const tConditions = Joi.object({
  id: id,
  _id: id,
  pack: Joi.string().trim().lowercase().empty(""),
  from_city: Joi.string().trim().lowercase().empty(""),
  to_city: Joi.string().trim().lowercase().empty(""),
  per_item: Joi.boolean().default(false),
  min_items: Joi.number().empty(""),
  max_items: Joi.number().empty(""),
  fee: Joi.number().required(),
}).min(2);

const wConditions = Joi.object({
  id: id,
  _id: id,
  pack: Joi.string().trim().lowercase().empty(""),
  warehouse_city: Joi.string().trim().lowercase().empty(""),
  min_days: Joi.number().empty(""),
  max_days: Joi.number().empty(""),
  final: Joi.boolean(),
  fee: Joi.number().required(),
}).min(2);

const schema = Joi.object({
  active: Joi.boolean().optional(),
  name: Joi.string().trim().optional(),
  packs: Joi.array().items(Joi.string().lowercase().trim()),
  //
  pickup: Joi.object({
    _default: Joi.number().default(0),
    conditions: Joi.array().items(pConditions).default([]),
  }).optional(),
  //
  order: Joi.object({
    _default: Joi.number().default(0),
    conditions: Joi.array().items(oConditions).default([]),
  }).optional(),
  //
  transfer: Joi.object({
    _default: Joi.number().default(0),
    conditions: Joi.array().items(tConditions).default([]),
  }).optional(),
  //
  warehousing: Joi.object({
    _default: Joi.number().default(0),
    conditions: Joi.array().items(wConditions).default([]),
  }).optional(),
  //
  refusal: Joi.object({
    _default: Joi.number().default(0),
    conditions: Joi.array().items(cConditions).default([]),
  }).optional(),
});

export const validateEditFees = async (data: any): Promise<Partial<IFees>> => {
  return await schema.required().validateAsync(data);
};
