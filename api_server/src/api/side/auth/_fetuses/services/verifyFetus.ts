import ClientError from "../../../../../config/linked/errors/ClientError";
import User from "@models/User";
import { IUser } from "@defs/user";
import { clearCached, getCached } from "../../../../../config/utils/redis";

export const verifyFetus = async (phone: string) => {
  const unsavedUser = await getCached<Pick<IUser & { role: "client" }, "name" | "password" | "isMainUser" | "role" | "client">>(
    `unverified:${phone}`
  );
  if (!unsavedUser) {
    throw new ClientError(`fetus ${phone} not found`);
  }
  const user = await User.create({ ...unsavedUser, phone: phone });
  await clearCached(`unverified:${phone}`);
  return { ...user.toObject(), password: undefined };
};
