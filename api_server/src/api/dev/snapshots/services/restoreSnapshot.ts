import ClientError from "@linked/errors/ClientError";
import Snapshot from "@models/Snapshot";
import { clearDatabase, ensureFileExists, restoreFile } from "../utils";
import { validateRestoreSnapshot } from "../validation/restore";

export const restoreSnapshot = async (data: any) => {
  const fields = await validateRestoreSnapshot(data);
  const snapshot = await Snapshot.findOne(fields);
  if (!snapshot) throw new ClientError(`snapshot not found`, `snapshot introuvable`);

  await ensureFileExists(snapshot.filename);
  await clearDatabase();
  await restoreFile(snapshot.filename);

  return snapshot;
};
