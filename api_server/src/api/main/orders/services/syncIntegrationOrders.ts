import ClientError from "@config/linked/errors/ClientError";
import User from "@models/User";
import { initIntegrationSync, validateSyncAttempt } from "../utils/integrations";
import { reqUser } from "@defs/request";
import { validateTriggerSync } from "../validation/sync";
import assert from "assert";

export const syncIntegrationOrders = async (data: any, user: reqUser) => {
  const fields = await validateTriggerSync(data, user.role);

  const warehouse_id = user.role === "warehouse" ? user.warehouse._id : fields.warehouse_id;
  assert(warehouse_id, "Warehouse ID not found");

  const warehouse = await User.findOne(
    { role: "warehouse", "warehouse._id": warehouse_id, isMainUser: true },
    "warehouse.integration warehouse._id"
  );

  if (warehouse?.warehouse?._id !== warehouse_id) {
    throw new ClientError("Warehouse not found");
  }

  if (!warehouse.warehouse.integration) {
    throw new ClientError("No integrations enabled", "Integrations pas activées");
  }

  validateSyncAttempt(warehouse.warehouse.integration.lastSynced);

  initIntegrationSync(warehouse._id, warehouse.warehouse.integration);

  warehouse.warehouse.integration.lastSynced = new Date();

  console.log(warehouse.warehouse.integration);

  await warehouse.save();

  return { success: true };
};
