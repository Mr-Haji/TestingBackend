import ClientError from "@linked/errors/ClientError";
import Joi from "joi";

export const validateEditTransfer = async (
  data: any,
  status: string,
  role: string
): Promise<{
  status: "cancelled" | "pending" | "in progress" | "fulfilled";
  items?: string[];
  pinned?: boolean;
  tags?: string[];
  force?: boolean;
  tainted?: boolean;
}> => {
  const schema = getSchema(status, role);
  return await schema.required().validateAsync(data);
};

function getSchema(status: string, role: string) {
  const valid = getValid(status, role);
  return Joi.object({
    pinned: Joi.boolean(),
    status: Joi.string()
      .trim()
      .valid(...valid),
    items: Joi.array().items(Joi.string().trim()).max(500).when("status", {
      is: "in progress",
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),
    tags: role !== "client" ? Joi.array().items(Joi.string().lowercase()) : Joi.forbidden(),
    force: ["admin", "followup"].includes(role)
      ? Joi.boolean().when("status", {
          is: "fulfilled",
          then: Joi.optional(),
          otherwise: Joi.forbidden(),
        })
      : Joi.forbidden(),
    tainted: ["warehouse"].includes(role) ? Joi.boolean().valid(true) : Joi.forbidden(),
  });
}

function getValid(status: string, role: string) {
  switch (status) {
    case "pending": {
      const opts = ["cancelled"];
      if (role === "warehouse") {
        opts.push("in progress");
      }
      return opts;
    }
    case "in progress": {
      const opts = ["cancelled"];
      if (["warehouse", "admin", "bot"].includes(role)) opts.push("fulfilled", "pending");
      if (role === "followup") opts.push("fulfilled"); // for forced fulfilled
      return opts;
    }
    case "fulfilled": {
      const opts = ["cancelled"];
      return opts;
    }
    case "cancelled": {
      const opts: string[] = [];
      return opts;
    }
    default:
      throw new ClientError(`${status} transfer cannot be edited`, `${status} transfert ne peut pas être modifié`);
  }
}
