import ClientError from "@linked/errors/ClientError";
import Fees from "@models/Fees";
import { ensureCityExists } from "@modulesB/cities/utils";
import { ClientSession } from "mongoose";
import { clearCached } from "../../../../config/utils/redis";
import { CACHE_KEY, deactiveAnyActive, ensurePartofPacks } from "../utils";
import { validateEditFees } from "../validation/edit";

export const editFee = async (id: string, data: any, session: ClientSession) => {
  const fees = await Fees.findOne({ _id: id });

  if (!fees) {
    throw new ClientError("fees not found", "fees introuvable");
  }

  const fields = await validateEditFees(data);

  if (fields.packs) {
    fees.packs = fields.packs;
    if (fees.active) {
      await deactiveAnyActive(fees._id, fees.packs, session);
    }
  }

  if (fields.active && !fees.active) {
    await deactiveAnyActive(fees._id, fees.packs, session);
    fees.active = true;
  }

  if (fields.active === false) {
    fees.active = false;
  }

  if (fields.pickup) {
    for (const condition of fields.pickup.conditions) {
      if (condition.warehouse_city) await ensureCityExists(condition.warehouse_city);
      if (condition.target_city) await ensureCityExists(condition.target_city);
      ensurePartofPacks(fees.packs, condition.pack);
    }

    fees.pickup = fields.pickup;
  }

  if (fields.order) {
    for (const condition of fields.order.conditions) {
      if (condition.warehouse_city) await ensureCityExists(condition.warehouse_city);
      if (condition.target_city) await ensureCityExists(condition.target_city);
      ensurePartofPacks(fees.packs, condition.pack);
    }
    fees.order = fields.order;
  }

  if (fields.transfer) {
    for (const condition of fields.transfer.conditions) {
      if (condition.from_city) await ensureCityExists(condition.from_city);
      if (condition.to_city) await ensureCityExists(condition.to_city);
      ensurePartofPacks(fees.packs, condition.pack);
    }
    fees.transfer = fields.transfer;
  }

  if (fields.warehousing) {
    for (const condition of fields.warehousing.conditions) {
      if (condition.warehouse_city) await ensureCityExists(condition.warehouse_city);
      ensurePartofPacks(fees.packs, condition.pack);
    }
    fees.warehousing = fields.warehousing;
  }

  if (fields.refusal) {
    for (const condition of fields.refusal.conditions) {
      if (condition.target_city) await ensureCityExists(condition.target_city);
      ensurePartofPacks(fees.packs, condition.pack);
    }
    fees.refusal = fields.refusal;
  }

  await clearCached(CACHE_KEY);
  return await fees.save({ session });
};
