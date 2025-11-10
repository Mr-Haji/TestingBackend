import { getDaysSince } from "@config/utils/misc";
import { ICycle } from "@defs/cycle";
import { IPayment } from "@defs/payment";
import { IPurge } from "@defs/purge";
import Item from "@models/Item";
import Payment from "@models/Payment";
import { getCurrentCycle } from "@modulesA/cycles/utils";
import { getClientWarehousingFee } from "@modulesB/fees/utils";
import { ClientSession, Document } from "mongoose";
import { getClientPack } from "../../../../config/linked/utils";

export const createPurgePayments = async (purge: IPurge, session: ClientSession) => {
  const clientCycle = await getCurrentCycle("admin-to-client", [purge.client._id]);
  const client_pack = await getClientPack(purge.client._id);

  const warehousingFeePayment = await getWarehousingPayment(
    purge._id,
    purge.client._id,
    client_pack,
    purge.items!.map(it => it._id)
  );

  addPaymentToCycle(clientCycle, warehousingFeePayment);
  await clientCycle.save({ session });
};

async function getWarehousingPayment(purge_id: string, client_id: string, client_pack: string, item_ids: string[]) {
  const details: { [key: string]: any } = { items: 0 };
  let amount = 0;

  const items = await Item.find({ _id: { $in: item_ids } }, "timestamps.entered warehouse.city").lean();

  for (const item of items) {
    const warehousingFee = await getClientWarehousingFee(
      item.warehouse!.city,
      getDaysSince(item.timestamps.entered!),
      true,
      client_pack
    );
    amount += warehousingFee.fee;
    details["items"] += 1;
    details[warehousingFee._id] ??= 0;
    details[warehousingFee._id] += 1;
  }

  return new Payment({
    type: "warehousing",
    amount: -amount,
    status: "fulfilled",
    description: "Items Returned",
    purge: { _id: purge_id, client: { _id: client_id } },
    details,
    bonusable: true,
  });
}

function addPaymentToCycle(cycle: ICycle & Document, payment: IPayment) {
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
