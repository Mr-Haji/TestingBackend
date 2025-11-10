import { dateValidator, productQuantityValidator } from "@config/utils/misc";
import { IPickup } from "@defs/pickup";
import { IUser } from "@defs/user";
import Joi from "joi";

export const validateEditPickup = async (
  data: any,
  status: string,
  role: string
): Promise<
  Partial<Pick<IPickup, "status" | "desired_date" | "target" | "tags" | "items_count" | "needs_packaging" | "packaging_type">> & {
    items: string[];
    pinned?: boolean;
    products: { product_id: string; quantity: number }[];
    deliverer_id?: string;
    confirm_text?: string;
    postponedBy?:string;
    support_request?: { category: string; sub_category?: string, created_by: Pick<IUser, "_id" | "role" | "name">; date: Date };
  }
> => {
  const schema = getSchema(status, role);
  return await schema.required().validateAsync(data);
};

function getSchema(status: string, role: string) {
  if (["fulfilled", "cancelled"].includes(status)) {
    return Joi.object({
      pinned: Joi.boolean(),
      tags: role !== "client" ? Joi.array().items(Joi.string().lowercase()) : Joi.forbidden(),
      support_request: ["followup", "client"].includes(role) ? Joi.object({
        category: Joi.string().trim().required(),
        sub_category: Joi.string().trim(),
      }) : Joi.forbidden()
    });
  }
  return Joi.object({
    status: Joi.string()
      .trim()
      .valid(...getStatus(status, role)),
    desired_date: Joi.string().custom(dateValidator).trim().allow(""),
    postponedBy: Joi.string().trim(),
    pinned: Joi.boolean(),
    target: getTarget(status, role),
    items: Joi.array()
      .items(Joi.string().trim())
      .min(1)
      .max(500)
      .when("status", {
        switch: [
          { is: "fulfilled", then: Joi.optional() }, // used to be required
          { is: "fulfilling", then: Joi.optional() },
        ],
        otherwise: status === "fulfilled" ? Joi.optional() : Joi.forbidden(),
      }),
    products: Joi.array()
      .items(
        Joi.object({
          product_id: Joi.string().trim().required(),
          quantity: Joi.number().required().min(1),
        })
      )
      .min(1)
      .custom(productQuantityValidator)
      .when("status", {
        is: "fulfilled",
        then: Joi.optional(),
        otherwise: Joi.forbidden(),
      }),
    deliverer_id:
      ["admin", "warehouse", "followup"].includes(role) && status === "pending" ? Joi.string().trim().allow("") : Joi.forbidden(),
    tags: role !== "client" ? Joi.array().items(Joi.string().lowercase()) : Joi.forbidden(),
    confirm_text: Joi.string(),
    items_count: role === "client" && status === "pending" ? Joi.number().min(1).empty("") : Joi.forbidden(),
    needs_packaging: status !== "pending" && role === "client" ? Joi.forbidden() : Joi.boolean(),
    packaging_type: !["admin", "warehouse", "followup"].includes(role) ? Joi.forbidden() : Joi.string().trim().allow(""),
    support_request: ["followup", "client"].includes(role) ? Joi.object({
      category: Joi.string().trim().required(),
      sub_category: Joi.string().trim(),
    }) : Joi.forbidden()
  }).oxor("products", "items");
}

function getStatus(status: string, role: string) {
  if (status === "pending") {
    const opts = ["problem", "cancelled"];
    if (role === "deliverer") opts.push("in progress");
    return opts;
  }

  if (status === "problem") {
    const opts = ["pending", "cancelled"];
    if (role === "deliverer") opts.push("in progress");
    return opts;
  }

  if (status === "in progress") {
    const opts = ["cancelled", "pending", "problem"];
    // if (role === "deliverer") opts.push("fulfilling");
    if (role === "warehouse") opts.push("fulfilled");
    return opts;
  }

  if (status === "fulfilling") {
    const opts = ["cancelled", "pending", "problem", "in progress"];
    if (role === "warehouse") opts.push("fulfilled");
    return opts;
  }

  if (status === "fulfilled") {
    const opts: string[] = [];
    return opts;
  }

  throw new Error(`Unexpected Pickup Status: ${status}`);
}

function getTarget(status: string, role: string) {
  return Joi.object({
    name: Joi.string().trim(),
    phone: Joi.string().trim(),
    city: status !== "pending" && role !== "deliverer" ? Joi.forbidden() : Joi.string().trim(),
    address: Joi.string().trim(),
  });
}
