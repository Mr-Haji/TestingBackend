import Snapshot from "@models/Snapshot";
import { clearDatabase, ensureFileExists, resetToBase } from "../utils";

export const resetDatabase = async () => {
  const defaultBackup = await Snapshot.findOne({ isDefault: true }, "filename").lean();
  const file = defaultBackup?.filename || "ma1.db";
  await ensureFileExists(file);
  await clearDatabase();
  await resetToBase(file);

  return { ok: true };
};
