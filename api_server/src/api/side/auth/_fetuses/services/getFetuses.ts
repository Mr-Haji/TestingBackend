import { IUser } from "@defs/user";
import { getCached, getCacheKeys, clearCached } from "../../../../../config/utils/redis";

type fetus = Pick<IUser & { role: "client" }, "name" | "password" | "isMainUser" | "role" | "client" | "timestamps">;
export const getFetuses = async () => {
  const keys = await getCacheKeys(`unverified:*`);
  const users: Array<fetus & { phone: string }> = [];

  for (const key of keys) {
    const val = await getCached<Omit<IUser & { role: "client" }, "phone">>(key);
    if (!val) {
      await clearCached(key);
      continue;
    }
    const phone = key.split(":")[1];
    users.push({ ...val, phone });
  }

  return users.sort((a, b) => new Date(b.timestamps.created).getTime() - new Date(a.timestamps.created).getTime());
};
