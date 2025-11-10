import { dateValidator, productQuantityValidator } from "@config/utils/misc";
import Joi from "joi";

export const validateEditOrder = async (data: any, status: string, role: string, lock_items?: boolean) => {
  const schema = getSchema(status, role, lock_items);
  return await schema.required().validateAsync(data);
};

function getSchema(status: string, role: string, lock_items?: boolean) {
  const valid = getValid(status, role);
  return Joi.object({
    pinned: Joi.boolean(),
    products:
      lock_items || (!["draft"].includes(status) && (["cancelled", "fulfilled"].includes(status) || role !== "followup"))
        ? Joi.forbidden()
        : Joi.array()
            .items(
              Joi.object({
                product_id: Joi.string().trim().required(),
                quantity: Joi.number()
                  .required()
                  .min(1)
                  .max(lock_items ? 1 : 99),
              })
            )
            .min(1)
            .max(lock_items ? 1 : 99)
            .unique("product_id")
            .custom(productQuantityValidator),
    target: getTarget(status, role),
    cost:
      ["cancelled", "fulfilled"].includes(status) || (status !== "draft" && role !== "followup")
        ? Joi.forbidden()
        : Joi.number().min(0).max(4000),
    status: !valid.length
      ? Joi.forbidden()
      : Joi.string()
          .trim()
          .valid(...valid),
    // prioritize: ["awaiting pickup", "awaiting transfer"].includes(status) ? Joi.boolean() : Joi.forbidden(),
    items: Joi.array().items(Joi.string().trim()).max(500).when("status", {
      is: "fulfilled",
      then: Joi.optional(), // because locked items
      otherwise: Joi.forbidden(),
    }),
    reserved: !["problem"].includes(status) ? Joi.forbidden() : Joi.boolean(),
    desired_date: ["cancelled", "fulfilled"].includes(status)
      ? Joi.forbidden()
      : Joi.string().trim().custom(dateValidator).allow(""),
    postponedBy: Joi.string().trim(),
    variableProducts: ["followup", "admin"].includes(role) ? Joi.boolean() : Joi.forbidden(),
    reset: ["cancelled, fulfilled", "draft"].includes(status) ? Joi.forbidden() : Joi.boolean(),
    deliverer_id:
      ["admin", "followup", "warehouse"].includes(role) && ["draft", "pending", "problem"].includes(status)
        ? Joi.string().lowercase().trim().allow("")
        : Joi.forbidden(),
    tags: role !== "client" ? Joi.array().items(Joi.string().lowercase()) : Joi.forbidden(),
    support_request: ["followup", "client"].includes(role) ? Joi.object() : Joi.forbidden(),
    locked_items: ["admin", "followup"].includes(role) ? Joi.boolean() : Joi.forbidden(),
  }).oxor(...getExclusiveKeys(status));
}

function getValid(status: string, role: string) {
  switch (status) {
    case "draft": {
      const opts = ["cancelled", "problem"];
      if (["client", "followup", "admin"].includes(role)) {
        opts.push("pending");
      }
      if (role === "warehouse") opts.push("fulfilled");
      return opts;
    }
    case "pending": {
      const opts = ["draft", "problem", "cancelled"];
      if (role === "deliverer") {
        opts.push("in progress");
      }
      if (role === "warehouse") opts.push("fulfilled");
      return opts;
    }
    case "in progress": {
      const opts = ["problem", "draft", "cancelled", "pending"];
      if (role === "deliverer") {
        opts.push("fulfilled", "refused");
      }
      if (role === "warehouse") opts.push("fulfilled");
      return opts;
    }
    case "problem": {
      const opts = ["draft", "cancelled"];
      if (["client", "followup", "bot", "admin", "warehouse"].includes(role)) {
        opts.push("pending");
      }
      if (role === "followup") opts.push("problem");
      if (role === "deliverer") opts.push("in progress");
      if (role === "warehouse") opts.push("fulfilled");
      return opts;
    }
    case "awaiting pickup": {
      const opts = ["draft", "problem", "pending", "cancelled"];
      if (role === "warehouse") opts.push("fulfilled");
      return opts;
    }
    case "awaiting transfer": {
      const opts = ["cancelled"];
      if (["followup", "warehouse", "admin"].includes(role)) {
        opts.push("draft", "problem", "pending");
      }
      if (role === "warehouse") opts.push("fulfilled");
      return opts;
    }
    case "fulfilled": {
      const opts = [];
      if (["admin", "followup"].includes(role)) {
        opts.push("in progress");
      }
      return opts;
    }
    case "cancelled": {
      const opts = [];
      if (["admin", "followup"].includes(role)) {
        opts.push("draft");
      }
      return opts;
    }
    default:
      throw new Error(`${status} order not editable`);
  }
}

function getTarget(status: string, role: string) {
  const fields: any = {};

  if (role !== "deliverer") {
    fields.name = Joi.string().trim();
    fields.phone = Joi.string().trim();
    fields.address = Joi.string().trim();
  }

  if (!["cancelled", "fulfilled"].includes(status)) {
    fields.city = Joi.string().lowercase();
  }

  return Joi.object(fields);
}

export const validateEditOrders = async (data: any): Promise<{ status: string; orders: string[] }> => {
  const schema = Joi.object({
    status: Joi.string().trim().valid("in progress").required(),
    orders: Joi.array().items(Joi.string().trim()).required(),
  });

  return await schema.required().validateAsync(data);
};

function getExclusiveKeys(status: string): string[] {
  if (status !== "draft") return ["reset", "target", "status", "products"];
  return ["reset"];
}
