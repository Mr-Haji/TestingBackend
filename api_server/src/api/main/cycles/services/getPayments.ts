import ClientError from "@linked/errors/ClientError";
import Cycle from "@models/Cycle";
import { QueryOptions } from "mongoose";

export const getPayments = async (_id: string, options: QueryOptions = {}) => {
  let limit = options?.limit || 15;
  const cycle = await Cycle.findOne({ _id }, undefined, {
    projection: { payments: { $slice: ["$payments", limit * -1] } },
  }).lean();

  if (!cycle) {
    throw new ClientError(`Payment not found`, `Paiement introuvable`);
  }

  return cycle.payments;
};
