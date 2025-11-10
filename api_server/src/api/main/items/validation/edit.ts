import ClientError from "@linked/errors/ClientError";
import Joi from "joi";

export const validateEditItem = async (
  data: any,
  status: string,
  role: string,
  isOwner: boolean,
): Promise<{
  status?: string;
  confirm_text?: string;
  locked_order_id?: string;
  deliverer_id?: string;
  last_inventory_scan?: { timestamp: Date; user: { _id: string; name: string } };
}> => {
  const schema = getSchema(status, role, isOwner);
  return schema.required().validateAsync(data);
};

function getSchema(status: string, role: string, isOwner: boolean) {
  const valid = getValid(status, role, isOwner);
  return Joi.object({
    status: Joi.string()
      .trim()
      .valid(...valid),
    locked_order_id: ["admin", "followup"].includes(role) ? Joi.string().valid("") : Joi.forbidden(),
    last_inventory_scan: Joi.object({
      timestamp: Joi.date().required(),
      user: Joi.object({
        _id: Joi.string().required(),
        name: Joi.string().required(),
      }),
    }),
    confirm_text: Joi.string().lowercase().trim(),
    deliverer_id:
      role !== "warehouse"
        ? Joi.forbidden()
        : Joi.string()
          .lowercase()
          .trim()
          .when("status", { is: "with deliverer", then: Joi.required(), otherwise: Joi.forbidden() }),
  });
}

function getValid(status: string, role: string, isOwner: boolean) {
  switch (status) {
    case "available": {
      const opts: string[] = [];
      if (role === "warehouse") opts.push("available", "with deliverer");
      // if (role === "warehouse" && isOwner) opts.push("missing"); // no time for logic
      if (role === "deliverer") opts.push("with deliverer");
      return opts;
    }
    case "with deliverer": {
      const opts: string[] = [];
      if (role === "deliverer") opts.push("with deliverer");
      if (role === "warehouse" && isOwner) opts.push("available", "with deliverer"); // -missing; no time for logic
      return opts;
    }
    case "undergoing order": {
      const opts: string[] = [];
      throw new ClientError("Item is undergoing order. [crit]", "Article en cours de livraison. [crit]");
      return opts;
    }
    case "undergoing transfer": {
      const opts: string[] = [];
      if (role === "warehouse" && !isOwner) opts.push("available");
      else throw new ClientError("Item is undergoing transfer. [crit]", "Article en cours de transfert. [crit]");
      return opts;
    }
    case "missing": {
      const opts: string[] = [];
      if (role === "warehouse") opts.push("available");
      else throw new ClientError("Item is missing. [crit]", "Article missing. [crit]");
      return opts;
    }
    case "awaiting pickup": {
      throw new ClientError(`Item has not been included in a pickup`, `Article n'a pas été inclus dans un rammassage`);
      break;
    }
    case "delivered": {
      // in case of surlock
      const opts: string[] = [];
      if (role === "deliverer") opts.push("with deliverer");
      if (role === "warehouse") opts.push("available");
      return opts;
    }
    default:
      throw new ClientError(`Cannot edit item that is ${status}`, `Impossible de modifier un article qui est ${status}`);
  }
}
