import { clearCached } from "../../../../../config/utils/redis";

export const delFetus = async (phone: string) => {
  return await clearCached(`unverified:${phone}`);
};
