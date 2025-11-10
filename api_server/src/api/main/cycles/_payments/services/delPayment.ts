import { reqUser } from "@defs/request";
import ClientError from "@linked/errors/ClientError";
import AdminPayment from "@models/AdminPayment";
import Cycle from "@models/Cycle";

export const delPayment = async (id: string, user: reqUser) => {
  const isAdminPayment = id.startsWith("ad");
  if (isAdminPayment) {
    const payment = await AdminPayment.findOne({ _id: id });
    if (!payment) {
      throw new Error(`payment not found.`);
    }

    if (user.role !== "admin" && payment.created_by._id !== user._id) {
      throw new ClientError(`payment can only be deleted by creator`);
    }

    await payment.remove();
  }

  const cycle = await Cycle.findOne({ "payments._id": id });
  if (!cycle) {
    throw new ClientError(`cycle does not exist`, `cycle introuvable`);
  }

  const payment = cycle.payments.find(payment => payment._id === id);
  if (!payment) {
    throw new Error(`payment not found in cycle. [crit]`);
  }

  if (payment.status !== "draft") {
    throw new ClientError(
      `payment cannot be deleted when it is ${payment.status}`,
      `paiement ne peut pas etre supprimé lorsqu'il est ${payment.status}`
    );
  }

  cycle.payments = cycle.payments.filter(payment => payment._id !== id);
  await cycle.save();
  return payment;
};
