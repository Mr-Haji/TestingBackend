import { IPayment } from "@defs/payment";
import { reqUser } from "@defs/request";
import Cycle from "@models/Cycle";
import AdminPayment from "@models/AdminPayment";
import { FilterQuery, QueryOptions } from "mongoose";
import { processInvoicesFilter, processRawInvoices } from "../utils/processing";

export const getInvoices = async (filter: FilterQuery<IPayment> = {}, options: QueryOptions = {}, user: reqUser) => {
  options.sort ||= { "timestamps.created": 1 };

  // @ts-ignore
  if (["admin", "payman"].includes(user.role) && filter.status === "admin") {
    return await AdminPayment.find().lean();
  }
  const cycle_filter = processInvoicesFilter(filter, user);
  const cycles = await Cycle.find(cycle_filter, undefined, options).lean(); // temporary solution
  const invoices = await processRawInvoices(cycles, filter, user);

  return invoices;
};
