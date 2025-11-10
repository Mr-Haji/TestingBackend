import PermissionError from "@linked/errors/PermissionError";
import { reqUser } from "@defs/request";
import { getClientReferralData } from "../utils";

export const getReferrals = async (user: reqUser) => {
  if (user.role !== "client") throw new PermissionError("Access unauthorized");
  return await getClientReferralData(user.client._id);
};
