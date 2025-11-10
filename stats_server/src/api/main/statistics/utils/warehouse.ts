import assert from "assert";
import User from "../../../../config/linked/models/User";
import { ICycle } from "../../../../config/linked/types/cycle";
import { IOrder } from "../../../../config/linked/types/order";
import { reqUser } from "../../../../config/linked/types/request";
import { DelivererStatistics, WarehouseStatistics } from "../../../../config/linked/types/statistics";
import { IUser } from "../../../../config/linked/types/user";
import { getDashboardStatistics } from "../services/getDashboardStatistics";
import { timeSpentInStatus2, findGreatestTime, msBetweenDates, avg } from "./misc";
import { processStatisticsFilter } from "./processing";

export function getWarehouseOrdersToCount(orders: Pick<IOrder, "status" | "refused">[]) {
  const count: WarehouseStatistics["data"]["count"] = {
    fulfilled_orders: 0,
    pending_orders: 0,
    problem_orders: 0,
    in_progress_orders: 0,
    awaiting_transfer_orders: 0,
    cancelled_orders: 0,
    refused_orders: 0,
    active_orders: 0,
    completion_rate_orders: 0,
  };

  for (const { status, refused } of orders) {
    switch (status) {
      case "fulfilled":
        count.fulfilled_orders++;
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
    count.fulfilled_orders / (count.cancelled_orders + count.refused_orders + count.fulfilled_orders);
  count.completion_rate_orders ||= 0;

  return count;
}

export function getWarehouseOrdersToTime(orders: IOrder[]) {
  const working_time: { [key: string]: number[] } = {
    pending_orders: [],
    problem_orders: [],
    in_progress_orders: [],
    awaiting_transfer_orders: [],
    requested_to_end_orders: [],
  };

  for (const { timeline, timestamps } of orders) {
    const time_spent_pending = timeSpentInStatus2("pending", timeline);
    if (time_spent_pending) working_time.pending_orders.push(time_spent_pending);

    const time_spent_interrupted = timeSpentInStatus2("problem", timeline);
    if (time_spent_interrupted) working_time.problem_orders.push(time_spent_interrupted);

    const time_spent_in_progress = timeSpentInStatus2("in progress", timeline);
    if (time_spent_in_progress) working_time.in_progress_orders.push(time_spent_in_progress);

    const time_spent_awaiting_transfer = timeSpentInStatus2("awaiting transfer", timeline);
    if (time_spent_awaiting_transfer) working_time.awaiting_transfer_orders.push(time_spent_awaiting_transfer);

    const end_time = findGreatestTime([timestamps.redrafted, timestamps.fulfilled, timestamps.cancelled]);
    if (end_time) {
      const time_spent_from_start_to_end = msBetweenDates(timestamps.created, end_time);
      if (time_spent_from_start_to_end) working_time.requested_to_end_orders.push(time_spent_from_start_to_end);
    }
  }

  const time: WarehouseStatistics["data"]["time"] = {
    pending_orders: avg(working_time.pending_orders) || 0,
    problem_orders: avg(working_time.problem_orders) || 0,
    in_progress_orders: avg(working_time.in_progress_orders) || 0,
    awaiting_transfer_orders: avg(working_time.awaiting_transfer_orders) || 0,
    requested_to_end_orders: avg(working_time.requested_to_end_orders) || 0,
  };

  return time;
}

export function getWarehouseCyclesToCapital(cycles: ICycle[] = []) {
  const capital: WarehouseStatistics["data"]["capital"] = {
    net: 0, //
  };

  for (const cycle of cycles) {
    const fromWarehouse = cycle.from.account === "warehouse";
    const toWarehouse = cycle.to.account === "warehouse";

    capital.net += cycle.total * (fromWarehouse ? -1 : 1);
  }

  return capital;
}

// export const getWarehouseDelivererStatistics = async (currentFilter: any, warehouse_id: string) => {
//   const { start_date, end_date } = processStatisticsFilter(currentFilter);

//   const deliverer_counts: WarehouseStatistics["data"]["deliverer_counts"] = [];

//   const deliverers: IUser[] = await User.find({
//     role: "deliverer",
//     active: true,
//     "deliverer.warehouse._id": warehouse_id,
//   }).lean();

//   const delivererUsers: reqUser[] = deliverers
//     .filter(us => us.role === "deliverer")
//     .map(del => ({
//       _id: del._id,
//       name: del.name,
//       role: "deliverer",
//       phone: del.phone,
//       deliverer: del.deliverer!,
//     }));

//   for (const user of delivererUsers) {
//     assert(user.role === "deliverer" && user.deliverer.warehouse._id === warehouse_id);

//     const data = (await getDashboardStatistics(
//       { start_date, end_date, previous: false, fresh: false },
//       user,
//       {}
//     )) as DelivererStatistics["data"];

//     deliverer_counts.push({
//       start_date,
//       end_date,
//       deliverer: {
//         _id: user._id,
//         name: user.name,
//         warehouse: { _id: user.deliverer.warehouse._id, city: user.deliverer.warehouse.city },
//       },
//       completion_rate_orders: data.count.completion_rate_orders,
//     });
//   }

//   return { deliverer_counts };
// };
