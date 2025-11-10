import ClientError from "@linked/errors/ClientError";
import Snapshot from "@models/Snapshot";
import { deleteFile } from "../utils";

export const delSnapshot = async (id: string) => {
  const snapshot = await Snapshot.findOne({ _id: id });
  if (!snapshot) throw new ClientError(`snapshot ${id} not found`, `snapshot ${id} introuvable`);

  await deleteFile(snapshot.filename);

  return await snapshot.remove();
};
