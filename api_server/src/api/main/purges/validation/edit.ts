import ClientError from "@config/linked/errors/ClientError";
import { dateValidator } from "@config/utils/misc";
import { IPurge } from "@defs/purge";
import Joi from "joi";

export const validateEditPurge = async (data: any,status: string,kind: string,role: string) => {
  const schema = getSchema(status, kind, role);
  return await schema.required().validateAsync(data);
};

function getSchema(status: string, kind: string, role: string) {
  const isOver = status === "fulfilled" || status === "cancelled";

  if (isOver) {
    return Joi.object({
      show_client: kind !== "onsite" || role === "client" ? Joi.forbidden() : Joi.boolean(),
    });
  }
  
  return Joi.object({
    status: Joi.string()
      .trim()
      .valid(...getStatus(status, kind, role)),
    desired_date: kind === "onsite" ? Joi.forbidden() : Joi.string().custom(dateValidator).trim().allow(""),
    target: kind === "onsite" ? Joi.forbidden() : getTarget(status, role),
    show_client: kind !== "onsite" || role === "client" ? Joi.forbidden() : Joi.boolean(),
    items: Joi.array().items(Joi.string().trim()).min(1).max(500).when("status", {
      is: "fulfilled",
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),
    support_request: ["followup", "client"].includes(role) ? Joi.object() : Joi.forbidden(),
    deliverer_id:
      ["admin", "warehouse", "followup"].includes(role) && status === "pending" && kind === "delivered"
        ? Joi.string().trim().allow("")
        : Joi.forbidden(),
  });
}

function getStatus(status: string, kind: string, role: string) {
  if (status === "pending") {
    const opts = [];
    if (role === "deliverer" && kind === "delivered") opts.push("in progress");
    if (role === "warehouse") {
      opts.push("cancelled");
      if (kind === "onsite") opts.push("fulfilled");
    }
    return opts;
  }

  if (status === "in progress") {
    const opts = ["cancelled", "pending"];

    if (role === "deliverer") opts.push("fulfilled");
    return opts;
  }

  throw new ClientError(`Cannot edit purge of status ${status}`, `Retours avec statut '${status}' n'est pas modifiable`);
}

function getTarget(status: string, role: string) {
  return Joi.object({
    name: Joi.string().trim(),
    phone: Joi.string().trim(),
    city: status !== "pending" && role !== "deliverer" ? Joi.forbidden() : Joi.string().trim(),
    address: Joi.string().trim(),
  });
}
