import { ICycle } from "../../../../config/linked/types/cycle";
import { IOrder } from "../../../../config/linked/types/order";
import { DelivererStatistics } from "../../../../config/linked/types/statistics";
import { timeSpentInStatus2, findGreatestTime, msBetweenDates, avg } from "./misc";

export function getDelivererOrdersToCount(orders: Pick<IOrder, "status" | "refused" | "deleted">[]) {
  const count: DelivererStatistics["data"]["count"] = {
    fulfilled_orders: 0, // number of fulfilled orders (the ones with sent warehouse payments);
    pending_orders: 0,
    problem_orders: 0,
    in_progress_orders: 0,
    cancelled_orders: 0,
    refused_orders: 0,
    active_orders: 0, // number of orders (pending, awating transfer, problem, in progress)
    completion_rate_orders: 0, // fulfilled orders count / (cancelled + fulfilled + draft)
  };

  for (const { status, refused } of orders) {
    switch (status) {
      case "fulfilled":
        count.fulfilled_orders++;
        break;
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
      case "cancelled":
        if (refused) count.refused_orders++;
        else count.cancelled_orders++;
        break;
      default:
        break;
    }
  }

  count.active_orders = count.pending_orders + count.in_progress_orders + count.problem_orders;
  count.completion_rate_orders =
    count.fulfilled_orders / (count.cancelled_orders + count.refused_orders + count.fulfilled_orders);
  count.completion_rate_orders ||= 0;
  return count;
}

export function getDelivererOrdersToTime(orders: IOrder[]) {
  const working_time: { [key: string]: number[] } = {
    in_progress_orders: [],
    started_to_end_orders: [],
  };

  for (const { timeline, timestamps, status } of orders) {
    const time_spent_in_progress = timeSpentInStatus2("in progress", timeline);
    if (time_spent_in_progress) working_time.in_progress_orders.push(time_spent_in_progress);

    if (["in progress", "fulfilled"].includes(status)) {
      const end_time = findGreatestTime([timestamps.redrafted, timestamps.fulfilled, timestamps.cancelled]);
      if (end_time) {
        const time_spent_from_start_to_end = msBetweenDates(timestamps.started!, end_time);
        if (time_spent_from_start_to_end) working_time.started_to_end_orders.push(time_spent_from_start_to_end);
      }
    }
  }

  const time: DelivererStatistics["data"]["time"] = {
    in_progress_orders: avg(working_time.in_progress_orders) || 0,
    started_to_end_orders: avg(working_time.started_to_end_orders) || 0,
  };

  return time;
}

export function getDelivererCyclesToCapital(cycles: ICycle[], orders: IOrder[]) {
  const gross = orders.reduce((sum, order) => sum + order.cost, 0);
  const away = cycles.reduce((sum, cycle) => sum + cycle.total, 0);
  const capital: DelivererStatistics["data"]["capital"] = {
    net: gross - away,
  };

  return capital;
}
