import { reqUser } from "@defs/request";
import { ensureNameUnique, ensurePartofPacks } from "../utils";
import { validateFees } from "../validation/create";
import { ensureCityExists } from "@modulesB/cities/utils";
import Fees from "@models/Fees";

export const addFees = async (data: any, user: reqUser) => {
  const fields = await validateFees(data);

  await ensureNameUnique(fields.name);

  for (const condition of fields.pickup.conditions) {
    if (condition.warehouse_city) await ensureCityExists(condition.warehouse_city);
    if (condition.target_city) await ensureCityExists(condition.target_city);
    ensurePartofPacks(fields.packs, condition.pack);
  }

  for (const condition of fields.order.conditions) {
    if (condition.warehouse_city) await ensureCityExists(condition.warehouse_city);
    if (condition.target_city) await ensureCityExists(condition.target_city);
    ensurePartofPacks(fields.packs, condition.pack);
  }

  for (const condition of fields.transfer.conditions) {
    if (condition.from_city) await ensureCityExists(condition.from_city);
    if (condition.to_city) await ensureCityExists(condition.to_city);
    ensurePartofPacks(fields.packs, condition.pack);
  }

  for (const condition of fields.warehousing.conditions) {
    if (condition.warehouse_city) await ensureCityExists(condition.warehouse_city);
  }

  for (const condition of fields.refusal.conditions) {
    if (condition.target_city) await ensureCityExists(condition.target_city);
    ensurePartofPacks(fields.packs, condition.pack);
  }

  const fees = await Fees.create(fields);

  return fees;
};
