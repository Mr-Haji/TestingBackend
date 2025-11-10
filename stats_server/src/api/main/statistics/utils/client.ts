import { ICycle } from "@defs/cycle";
import Cycle from "@models/Cycle";
import { FilterQuery } from "mongoose";
import { getPreviousMonthsRange } from "./misc";
import Order from "../../../../config/linked/models/Order";
import { IOrder } from "../../../../config/linked/types/order";
import { reqUser } from "../../../../config/linked/types/request";
import { ClientStatistic } from "../../../../config/linked/types/statistics";
import { getDashboardStatistics } from "../services/getDashboardStatistics";
import { processStatisticsFilter } from "./processing";

export function getClientOrdersToCount(orders: Pick<IOrder, "status" | "refused" | "deleted" | "earning_settled">[]) {
  const count: ClientStatistic["data"]["count"] = {
    fulfilled_orders: 0, // number of fulfilled orders (the ones with sent warehouse payments);
    draft_orders: 0,
    pending_orders: 0,
    problem_orders: 0,
    in_progress_orders: 0,
    awaiting_transfer_orders: 0,
    awaiting_pickup_orders: 0,
    cancelled_orders: 0,
    refused_orders: 0,
    active_orders: 0, // number of orders (pending, awating transfer, problem, in progress)
    completion_rate_orders: 0, // fulfilled orders count / (cancelled + fulfilled + draft)
  };

  for (const { status, refused, earning_settled } of orders) {
    switch (status) {
      case "fulfilled":
        // if(!earning_settled) count.in_progress_orders++;
        count.fulfilled_orders++;
        break;
      case "draft":
        count.draft_orders++;
        break;
      case "pending":
        count.pending_orders++;
        break;
      case "problem":
        count.problem_orders++;
        break;
      case "in progress":
        count.in_progress_orders++;
        break;
      case "awaiting transfer":
        count.awaiting_transfer_orders++;
        break;
      case "awaiting pickup":
        count.awaiting_pickup_orders++;
        break;
      case "cancelled":
        if (refused) count.refused_orders++;
        else count.cancelled_orders++;
        break;
      default:
        break;
    }
  }

  count.active_orders = count.awaiting_transfer_orders + count.pending_orders + count.in_progress_orders + count.problem_orders;
  count.completion_rate_orders =
    count.fulfilled_orders / (count.cancelled_orders + count.refused_orders + count.draft_orders + count.fulfilled_orders);

  count.completion_rate_orders ||= 0;
  return count;
}

export function getClientCyclesToCapital(cycles: ICycle[], orders: IOrder[]) {
  const capital: ClientStatistic["data"]["capital"] = {
    net: cycles.reduce((sum, cycle) => sum + cycle.total + cycle.pending, 0),
    gross: orders.reduce((sum, order) => sum + order.cost, 0),
  };

  return capital;
}

export async function getClientPreviousStatistics(
  statFilters: {
    start_date?: Date;
    end_date?: Date;
    client_id?: string;
    warehouse_id?: string;
    deliverer_id?: string;
  },
  user: reqUser,
  monthsBack: number = 3
) {
  const previous_counts: ClientStatistic["data"]["previous_counts"] = [];
  const previous_capitals: ClientStatistic["data"]["previous_capitals"] = [];

  const ranges = getPreviousMonthsRange(statFilters.start_date ?? new Date(), monthsBack);

  for (const { start_date, end_date } of ranges) {
    const data = (await getDashboardStatistics(
      { ...statFilters, start_date, end_date, previous: false, fresh: false },
      user,
      {}
    )) as ClientStatistic["data"];

    previous_counts.push({
      start_date,
      end_date,
      fulfilled_orders: data.count.fulfilled_orders,
      active_orders: data.count.active_orders,
      cancelled_orders: data.count.cancelled_orders,
      refused_orders: data.count.refused_orders,
      completion_rate_orders: data.count.completion_rate_orders,
    });
    previous_capitals.push({ start_date, end_date, net: data.capital.net, gross: data.capital.gross });
  }

  return { previous_counts, previous_capitals };
}
