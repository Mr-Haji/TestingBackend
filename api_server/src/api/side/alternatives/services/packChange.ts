import { ClientSession } from "mongoose";
import ClientError from "../../../../config/linked/errors/ClientError";
import User from "../../../../config/linked/models/User";
import { updateDocumentsPackChange } from "../utils/pack";
import { validatePackChange } from "../validation/pack";

export const packChange = async (data: any, session: ClientSession) => {
  const fields = await validatePackChange(data);

  if (fields.from_pack === fields.to_pack) throw new ClientError(`Cannot change to the same pack`);

  {
    const { ok, n, nModified } = await User.updateMany(
      { role: "client", "client.pack": fields.from_pack },
      { $set: { "client.pack": fields.to_pack } },
      { session }
    );
    if (!ok) throw new Error("failed to make change");
  }

  await updateDocumentsPackChange(fields.from_pack, fields.to_pack, session);

  return fields.to_pack;
};
