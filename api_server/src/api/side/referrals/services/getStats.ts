import { reqUser } from "@defs/request";
import { getReferrerStats } from "../utils";

export const getStats = async (user: reqUser) => {
  if (user.role !== "client") throw new Error(`${user.role} cannot access this resource. [crit]`);
  return await getReferrerStats(user.client._id);
};
