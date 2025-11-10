import ClientError from "@linked/errors/ClientError";
import Joi from "joi";

export const validateEditContainer = async (data: any, status: string, role: string, isSender: boolean) => {
  const schema = getSchema(status, role, isSender);
  return await schema.required().validateAsync(data);
};

function getSchema(status: string, role: string, isSender: boolean) {
  const valid = getValid(status, role, isSender);
  return Joi.object({
    status: Joi.string()
      .trim()
      .valid(...valid),
  });
}

function getValid(status: string, role: string, isSender: boolean) {
  switch (status) {
    case "pending": {
      const opts = [];
      if (isSender) opts.push("sent", "discarded");
      return opts;
    }
    case "sent": {
      const opts = [];
      if (isSender) opts.push("pending", "discarded");
      // else opts.push("arrived");
      opts.push("arrived"); // for main warehouse
      return opts;
    }
    case "arrived": {
      const opts = [];
      if (!isSender || role === "bot" || role === "admin") opts.push("resolved");
      return opts;
    }
    default:
      throw new ClientError(`cannot edit ${status}`, `ne peut pas modifier ${status}`);
  }
}
