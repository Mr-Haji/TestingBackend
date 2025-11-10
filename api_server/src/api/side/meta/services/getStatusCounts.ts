import { reqUser } from "@defs/request";
import { getCounts } from "../utils";

export const getStatusCounts = async (model: string, filter: any, user: reqUser) => {
  const counts = await getCounts(model, filter, user);

  return counts;
};
