import { ICycle } from "@defs/cycle";
import { reqUser } from "@defs/request";
import { FilterQuery, QueryOptions } from "mongoose";
import { getCycles } from "./getCycles";

export const getCyclesTotal = async (filter: FilterQuery<ICycle> = {}, options: QueryOptions = {}, user: reqUser) => {
  options.projection ??= {};
  options.projection.total = 1;
  options.projection["payments.order._id"] = 1;

  const cycles = await getCycles(filter, options, user);

  const count = cycles.length;
  const total = cycles.reduce((sum, cycle) => sum + cycle.total, 0);

  const uniqueOrderIds: string[] = [];

  for (const cycle of cycles) {
    for (const payment of cycle.payments) {
      let order_id = payment.order?._id;
      if (!order_id) continue;
      if (uniqueOrderIds.includes(order_id)) continue;
      uniqueOrderIds.push(order_id);
    }
  }

  return { count, total, orders: uniqueOrderIds.length };
};
