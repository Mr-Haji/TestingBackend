import { reqUser } from "@defs/request";
import { ClientSession, Document } from "mongoose";
import Cycle from "@models/Cycle";
import ClientError from "@linked/errors/ClientError";
import { validateEditPayment } from "../validation/edit";
import AdminPayment from "@models/AdminPayment";
import PermissionError from "@config/linked/errors/PermissionError";
import { ICycle } from "../../../../../config/linked/types/cycle";
import { addPaymentToCycle, getCurrentCycle } from "../../utils";

export const editPayment = async (id: string, data: any, user: reqUser, session: ClientSession) => {
  if (id.startsWith("ad")) {
    if (user.role !== "admin") throw new PermissionError("cannot edit admin payment");
    const adminPayment = await AdminPayment.findOne({ _id: id });
    if (!adminPayment) throw new ClientError(`payment ${id} not found`, `paiement ${id} introuvable`);

    const fields = await validateEditPayment(data);

    if (fields.status === "fulfilled") {
      adminPayment.status = "fulfilled";
    }

    return await adminPayment.save();
  }
  const cycle = await Cycle.findOne({ "payments._id": id });
  if (!cycle) {
    throw new ClientError(`cycle does not exist`, `cycle introuvable`);
  }
  let newCycle: (ICycle & Document) | undefined;

  const payment = cycle.payments.find(pay => pay._id === id);
  if (!payment) {
    throw new Error(`payment not found in cycle. [crit]`);
  }

  if (payment.status !== "draft") {
    throw new ClientError(
      `payment cannot be edited when it is ${payment.status}`,
      `paiement ne peut pas etre modifie lorsqu'il est ${payment.status}`
    );
  }

  if (user.role === "payman" && payment.created_by?.role === "payman") throw new PermissionError("cannot edit payment");

  const fields = await validateEditPayment(data);

  if (fields.status === "fulfilled") {
    const sign = payment.amount < 0 ? "-" : "+";
    payment.status = "fulfilled";
    payment.timestamps.fulfilled = new Date();

    if (cycle.status === "active") {
      cycle.total += payment.amount;
      cycle.timeline.push(`total => ${sign} ${Math.abs(payment.amount)} (${payment._id})`);
    } else {
      // remove from old cycle
      cycle.payments = cycle.payments.filter(pay => pay._id !== payment._id);

      // // create new cycle and add payment to it
      // const result = await Cycle.create([{ to: cycle.to, from: cycle.from, status: "active" }], { session });
      // newCycle = result[0];
      // newCycle.payments.push(payment);
      // newCycle.total += payment.amount;
      // newCycle.timeline.push(`total => ${sign} ${Math.abs(payment.amount)} (${payment._id})`);

      const type = (() => {
        if (cycle.from.account === "warehouse") return "warehouse-to-admin";
        if (cycle.to.account === "client") return "admin-to-client";
        throw new Error(`unexpected non active cycle ${cycle._id} from: ${cycle.from.account} to ${cycle.to.account}`);
      })();

      const args = (() => {
        if (cycle.from.account === "warehouse") return [cycle.from.warehouse._id];
        if (cycle.to.account === "client") return [cycle.to.client._id];
        throw new Error(`unexpected non active cycle ${cycle._id} from: ${cycle.from.account} to ${cycle.to.account}`);
      })();

      newCycle = await getCurrentCycle(type, args, session);
      addPaymentToCycle(newCycle, payment);
    }

    cycle.markModified("payments");
  }

  await cycle.save({ session });
  await newCycle?.save({ session });
  return payment;
};
