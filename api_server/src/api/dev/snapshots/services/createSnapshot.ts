import Snapshot from "@models/Snapshot";
import { disableCurrentDefault, generateSnapshot } from "../utils";
import { validateCreateSnapshot } from "../validation/create";

export const createSnapshot = async (data: any) => {
  const fields = await validateCreateSnapshot(data);

  const filename = await generateSnapshot(fields.filename, fields.file, fields.fromProduction);

  if (fields.isDefault) await disableCurrentDefault();

  const snapshot = await Snapshot.create({ filename, description: fields.description, isDefault: fields.isDefault });

  return snapshot;
};
