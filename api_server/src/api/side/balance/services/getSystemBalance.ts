import { getAdminBalance } from "../utils";
import { IAdminPayment } from "@defs/admin_payment";

export const getSystemBalance = async (medium: IAdminPayment["medium"]) => {
  return await getAdminBalance(medium);
};
