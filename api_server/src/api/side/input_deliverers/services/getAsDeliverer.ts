import { reqUser } from "@defs/request";
import ClientError from "../../../../config/linked/errors/ClientError";
import { getWarehouseDelAsOptions } from "../utils";

export const getAsDeliverer = async (user: reqUser, warehouseId?: string) => {
  if (user.role !== "warehouse" && user.role !== "followup") throw new Error(`${user.role} access this resource. [crit]`);
  if (user.role !== "warehouse" && !warehouseId) throw new ClientError("'warehouse_id' query param needed");
  const options = await getWarehouseDelAsOptions(user.role === "warehouse" ? user.warehouse._id : warehouseId!);
  return options;
};
