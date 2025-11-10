import Joi from "joi";

export function validateTriggerSync(data: any, role: string): Promise<{ warehouse_id: string }> {
  const schema = Joi.object({
    warehouse_id: role === "warehouse" ? Joi.forbidden() : Joi.string().required(),
  });

  return schema.validateAsync(data);
}
