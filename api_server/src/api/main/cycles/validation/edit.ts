import ClientError from "@linked/errors/ClientError";
import { ICycle } from "@defs/cycle";
import Joi from "joi";

export const validateEditCycle = async (
  data: any,
  role: string,
  status: ICycle["status"],
  from_account: ICycle["from"]["account"]
): Promise<{ status?: "paid" | "sent"; total?: number; payment_info?: string; update_acknowledged?: boolean }> => {
  const schema = getSchema(role, status, from_account);

  return await schema.required().validateAsync(data);
};

function getSchema(role: string, status: string, from_account: ICycle["from"]["account"]) {
  switch (role) {
    case "payman":
      if (from_account === "warehouse" && !["paid", "sent"].includes(status)) {
        throw new ClientError(
          "Cannot edit payment that has not been 'sent' or 'paid'",
          "Impossible de modifier un paiement qui n'a pas été envoyé ou payé"
        );
      }
      return Joi.object({
        status: status === "paid" ? Joi.forbidden() : Joi.string().trim().valid("paid"),
        total: Joi.number().when("status", {
          is: "paid",
          then: Joi.optional(),
          otherwise: Joi.forbidden(),
        }),
        update_acknowledged: status !== "paid" ? Joi.boolean() : Joi.forbidden(),
        payment_info: ["sent", "paid"].includes(status) ? Joi.string().trim() : Joi.forbidden(),
      });
    case "deliverer":
    case "warehouse":
      if (!["active", "paid"].includes(status)) {
        throw new ClientError(
          "Cannot edit payment cycle that has been 'sent'",
          "Impossible de modifier un cycle de paiement qui a été envoyé"
        );
      }
      const valid = from_account === "deliverer" ? "paid" : "sent"; // can only set to sent for admin
      return Joi.object({
        status: Joi.string().trim().valid(valid),
        total: Joi.number(),
        payment_info: Joi.string().trim(),
      });
    default:
      return Joi.object({
        payment_info: Joi.string().trim(),
      });
  }
}

export const validateEditMass = async (data: any): Promise<{ cycle_ids: string[]; status: "paid" }> => {
  const schema = Joi.object({
    cycle_ids: Joi.array().items(Joi.string().trim()).required(),
    status: Joi.string().trim().valid("paid").required(),
  });
  return await schema.required().validateAsync(data);
};
