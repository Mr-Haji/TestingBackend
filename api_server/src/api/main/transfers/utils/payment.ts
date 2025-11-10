import { ICycle } from "@defs/cycle";
import { IPayment } from "@defs/payment";
import { ITransfer } from "@defs/transfer";
import Payment from "@models/Payment";
import { getCurrentCycle } from "@modulesA/cycles/utils";
import { getClientTransferFee } from "@modulesB/fees/utils";
import { ClientSession, Document } from "mongoose";
import { getClientPack } from "../../../../config/linked/utils";

export const createTransferPayments = async (transfer: ITransfer, session: ClientSession) => {
  const items = transfer.items!;
  const from_city = transfer.from_city;
  const to_city = transfer.to_city;

  const client_pack = await getClientPack(transfer.client._id);

  const clientFee = await getClientTransferFee(from_city, to_city, items.length, client_pack);

  const clientCycle = await getCurrentCycle("admin-to-client", [transfer.client._id], session);

  const paymentToClient = new Payment({
    type: "transfer",
    amount: -clientFee.fee,
    status: "fulfilled",
    description: "Transfer Completed",
    transfer: { _id: transfer._id, client: { _id: transfer.client._id } },
    details: {
      from_city,
      to_city,
      fee: clientFee.fee,
      items: items.length,
      condition: clientFee._id,
    },
    bonusable: true,
  });

  addPaymentToCycle(clientCycle, paymentToClient);

  await clientCycle.save({ session });
};

function addPaymentToCycle(cycle: ICycle & Document, payment: IPayment) {
  const { _id, amount, status, bonusable } = payment;
  const sign = amount >= 0 ? "+" : "-";

  if (status === "fulfilled" && !bonusable) {
    cycle.total += amount;
    cycle.timeline.push(`total => ${sign} ${Math.abs(amount)} (${_id})`);
  }

  if (status === "pending" && !bonusable) {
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
