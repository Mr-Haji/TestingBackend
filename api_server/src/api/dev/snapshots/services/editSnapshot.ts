import ClientError from "@config/linked/errors/ClientError";
import Snapshot from "@models/Snapshot";
import { disableCurrentDefault } from "../utils";
import { validateEditSnapshot } from "../validation/edit";

export const editSnapshot = async (id: string, data: any) => {
  const snapshot = await Snapshot.findOne({ _id: id });
  if (!snapshot) throw new ClientError(`snapshot ${id} not found`, `snapshot ${id} introuvable`);

  const fields = await validateEditSnapshot(data);

  if (typeof fields.description === "string") {
    snapshot.description = fields.description;
  }

  if (typeof fields.isDefault === "boolean") {
    if (fields.isDefault) await disableCurrentDefault(id);
    snapshot.isDefault = fields.isDefault;
  }

  return await snapshot.save();
};
