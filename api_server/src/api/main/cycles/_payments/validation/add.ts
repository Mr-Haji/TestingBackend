import Joi from "joi";

export const validateAddPayment = async (
  data: any,
  role: string
): Promise<{
  amount: number;
  description: string;
  client_id?: string;
  warehouse_id?: string;
  bonus?: boolean;
  medium?: "cash" | "bank";
  file?: string;
}> => {
  const schema = getSchema(role);
  return await schema.required().validateAsync(data);
};

function getSchema(role: string) {
  const schema = Joi.object({
    amount: role === "warehouse" ? Joi.number().max(-1).required() : Joi.number().required(),
    description: Joi.string().trim().required(),
    client_id: role === "warehouse" ? Joi.string().trim().empty("").required() : Joi.string().trim().empty(""),
    warehouse_id: !["payman", "admin"].includes(role) ? Joi.forbidden() : Joi.string().trim().empty(""),
    bonus: !["payman", "admin"].includes(role) ? Joi.forbidden() : Joi.boolean(),
    file: !["payman", "admin"].includes(role) ? Joi.forbidden() : Joi.string().trim(),
    medium: !["payman", "admin"].includes(role) ? Joi.forbidden() : Joi.string().valid("cash", "bank"),
  })
    .oxor("client_id", "warehouse_id")
    .without("warehouse_id", "bonus");
  return schema;
}
