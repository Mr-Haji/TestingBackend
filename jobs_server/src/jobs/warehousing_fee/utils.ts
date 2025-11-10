import ClientError from "@config/linked/errors/ClientError";
import { CycleClient, DocumentClient } from "../../config/linked/types/utils";
import { cycleType, ICycle } from "@defs/cycle";
import { IPayment } from "@defs/payment";
import Cycle from "@models/Cycle";
import User from "@models/User";
import Fees from "@models/Fees";
import { FilterQuery } from "mongoose";
import { iwarehousecondition } from "@defs/fees";
import assert from "assert";

// copied from api_server/src/api/main/orders/processing
export function addPaymentToCycle(cycle: ICycle & Document, payment: IPayment) {
  const { _id, amount, status, bonusable } = payment;
  const sign = amount >= 0 ? "+" : "-";

  if (status === "fulfilled" && !bonusable) {
    cycle.total += amount;
    cycle.timeline.push(`total => ${sign} ${Math.abs(amount)} (${_id})`);
  }
  if (status === "pending") {
    cycle.pending += amount;
    cycle.timeline.push(`pending => ${sign} ${Math.abs(amount)} (${_id})`);
  }

  if (status === "fulfilled" && bonusable) {
    cycle.bonus ??= 0;
    cycle.bonus += amount;

    if (cycle.bonus > -1) {
      cycle.timeline.push(`bonus => ${sign} ${Math.abs(amount)} (${_id})`);
    }

    if (cycle.bonus < 0) {
      cycle.timeline.push(`bonus => ${sign} ${Math.abs(amount - cycle.bonus)} (${_id})`);
      cycle.total += cycle.bonus;
      cycle.timeline.push(`total => ${sign} ${Math.abs(cycle.bonus)} (${_id})`);
      cycle.bonus = 0;
    }
  }
  cycle.payments.push(payment);
}

export async function getCurrentCycle(type: cycleType, args: string[]) {
  const filter: FilterQuery<ICycle> = {};

  switch (type) {
    case "admin-to-client":
      filter["from.account"] = "admin";
      filter["to.client._id"] = args[0];
      filter["to.account"] = "client";
      break;
    default:
      throw new Error(`unexpected cycle type`);
  }

  const existingCycle = await Cycle.findOne({ status: "active", ...filter });
  if (existingCycle) return existingCycle;

  if (filter["to.client._id"]) {
    filter["to.client"] = await getCycleClient(filter["to.client._id"]);
  }

  return new Cycle({ status: "active", ...filter });
}

export const getClientWarehousingFee = async (warehouse_city: string, days: number, final: boolean, client_pack: string) => {
  client_pack = client_pack.toLowerCase();
  const fees = await Fees.findOne({ active: true, packs: client_pack }, "warehousing").lean();
  if (!fees) {
    return { _id: "404", fee: 0 };
  }
  const match = fees.warehousing.conditions.sort(mostSpecificC).find(condition => {
    if (condition.pack) {
      if (condition.pack !== client_pack) return false;
    }
    if (typeof condition.final !== "undefined") {
      if (condition.final !== final) return false;
    }
    if (condition.warehouse_city) {
      if (condition.warehouse_city !== warehouse_city) return false;
    }
    if (condition.min_days) {
      if (condition.min_days > days) return false;
    }
    if (condition.max_days) {
      if (condition.max_days < days) return false;
    }
    return true;
  });

  if (match) {
    return { _id: match._id, fee: match.fee };
  }
  return { _id: "_default", fee: fees.warehousing._default };
};

function mostSpecificC(a: iwarehousecondition, b: iwarehousecondition) {
  const num = Object.keys(b).length - Object.keys(a).length;
  return num;
}

export const getDaysSince = (new_date: Date) => {
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor((Date.now() - new Date(new_date).getTime()) / oneDay);
};

// copied from api
export const getDocumentClient = async (id: string): Promise<DocumentClient> => {
  const user = await User.findOne({ role: "client", "client._id": id }).lean();

  assert(!!user, `client user ${id} exists`);

  return {
    _id: user.client!._id,
    brand: user.client!.brand,
    user: { _id: user._id, name: user.name, phone: user.phone },
    pack: user.client!.pack,
  };
};

export const getCycleClient = async (id: string): Promise<CycleClient> => {
  const user = await User.findOne({ role: "client", "client._id": id, isMainUser: true }).lean();

  assert(!!user, `client user ${id} exists`);

  return {
    _id: user.client!._id,
    brand: user.client!.brand,
    user: { _id: user._id, name: user.name, phone: user.phone },
    pack: user.client!.pack,
    bank: user.client!.bank,
  };
};
