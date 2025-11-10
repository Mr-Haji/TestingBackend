import { IAdminPayment } from "@defs/admin_payment";
import { ICycle } from "@defs/cycle";
import { avg, findGreatestTime, getPreviousMonthsRange, getPreviousWeeksRange, msBetweenDates, timeSpentInStatus2 } from "./misc";
import { IOrder } from "../../../../config/linked/types/order";
import { reqUser } from "../../../../config/linked/types/request";
import { AdminStatistic } from "../../../../config/linked/types/statistics";
import { getDashboardStatistics } from "../services/getDashboardStatistics";
import { processStatisticsFilter } from "./processing";
import User from "../../../../config/linked/models/User";
import assert from "assert";
import { IUser } from "../../../../config/linked/types/user";
import { getDelivererOrdersToCount } from "./deliverer";
import { IPickup } from "../../../../config/linked/types/pickup";

export function getAdminOrdersToCount(orders: IOrder[], pickups: IPickup[] = []) {
  const count: AdminStatistic["data"]["count"] = {
    fulfilled_orders: 0, // number of fulfilled orders (the ones with sent warehouse payments);
    draft_orders: 0,
    pending_orders: 0,
    problem_orders: 0,
    in_progress_orders: 0,
    awaiting_transfer_orders: 0,
    awaiting_pickup_orders: 0,
    cancelled_orders: 0,
    deleted_orders: 0,
    refused_orders: 0,
    active_orders: 0, // number of orders (pending, awating transfer, problem, in progress)
    completion_rate_orders: 0, // fulfilled orders count / (cancelled + fulfilled + draft)
    fulfilled_pickups: 0,
  };

  for (const { status, refused, deleted } of orders) {
    switch (status) {
      case "fulfilled":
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
        if (deleted) count.deleted_orders++;
        else if (refused) count.refused_orders++;
        else count.cancelled_orders++;
        break;
      default:
        break;
    }
  }

  count.active_orders = count.awaiting_transfer_orders + count.pending_orders + count.in_progress_orders + count.problem_orders;
  count.completion_rate_orders =
    count.fulfilled_orders /
    (count.cancelled_orders + count.refused_orders + count.draft_orders + count.fulfilled_orders + count.deleted_orders);
  count.completion_rate_orders ||= 0;

  for (const { status } of pickups) {
    switch (status) {
      case "fulfilled":
        count.fulfilled_pickups++;
        break;
      default:
        break;
    }
  }

  return count;
}

export function getAdminOrdersToTime(orders: IOrder[]) {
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

  const time: AdminStatistic["data"]["time"] = {
    pending_orders: avg(working_time.pending_orders) || 0,
    problem_orders: avg(working_time.problem_orders) || 0,
    in_progress_orders: avg(working_time.in_progress_orders) || 0,
    awaiting_transfer_orders: avg(working_time.awaiting_transfer_orders) || 0,
    requested_to_end_orders: avg(working_time.requested_to_end_orders) || 0,
  };

  return time;
}

export function getAdminCyclesToCapital(cycles: ICycle[] = [], admin_payments: IAdminPayment[] = []) {
  const capital: AdminStatistic["data"]["capital"] = {
    net: 0, //
    transfers_in: 0, //
    warehousing_in: 0,
    refused_in: 0,
    client_invoices_in: 0,
    client_invoices_out: 0,
    warehouse_invoices_in: 0,
    warehouse_invoices_out: 0,
    referral_out: 0,
    packaging_in: 0,
    orders_in: 0,
    orders_out: 0,
    pickups_in: 0,
    pickups_out: 0,
    admin_payments_cash_in: 0,
    admin_payments_cash_out: 0,
    admin_payments_bank_in: 0,
    admin_payments_bank_out: 0,
  };

  for (const cycle of cycles) {
    const fromAdmin = cycle.from.account === "admin";
    const toAdmin = cycle.to.account === "admin";

    capital.net += cycle.total * (fromAdmin ? -1 : 1);

    for (const { status, _id, amount, type, description, details, bonusable } of cycle.payments) {
      // if (bonusable) continue; // ignore bonusable
      if (status !== "fulfilled") {
        console.log(`unfulfilled payment ${_id} in paid cycle ${cycle._id} `);
        continue;
      }
      switch (type) {
        case "transfer":
          // if (toAdmin && amount < 0) capital.transfers_out += amount * -1;
          if (toAdmin && amount > 0) capital.transfers_in += amount;
          // if(fromAdmin && amount > 0) capital.transfers_out += amount;
          if (fromAdmin && amount < 0) capital.transfers_in += amount * -1;
          break;
        case "pickup":
          if (description.includes("Packaging")) {
            if (fromAdmin && amount < 0) capital.packaging_in += amount * -1;
          } else {
            if (fromAdmin && amount > 0) capital.pickups_out += amount;
            if (fromAdmin && amount < 0) capital.pickups_in += amount * -1;
            if (toAdmin && amount > 0) capital.pickups_in += amount;
            if (toAdmin && amount < 0) capital.pickups_out += amount * -1;
          }
          break;
        case "warehousing":
          if (fromAdmin && amount < 0) capital.warehousing_in += amount * -1;
          // if (fromAdmin && amount > 0) capital.warehousing_out += amount;
          if (toAdmin && amount > 0) capital.warehousing_in += amount;
          // if (toAdmin && amount < 0) capital.warehousing_out += amount * -1;

          break;
        case "order":
          // non refusal
          if (description.includes("Refused")) {
            if (fromAdmin && amount < 0) capital.refused_in += amount * -1;
            // if (fromAdmin && amount > 0) capital.refused_out += amount
            if (toAdmin && amount > 0) capital.refused_in += amount;
            // if (toAdmin && amount < 0) capital.refused_out += amount * -1;
          } else {
            if (fromAdmin && amount < 0) capital.orders_in += amount * -1;
            if (fromAdmin && amount > 0) capital.orders_out += amount;
            if (toAdmin && amount > 0) capital.orders_in += amount;
            if (toAdmin && amount < 0) capital.orders_out += amount * -1;
          }
          break;
        case "other":
          if (description.includes("Referral")) {
            if (fromAdmin && amount > 0) capital.referral_out += amount;
          } else {
            if (fromAdmin && amount < 0) capital.client_invoices_in += amount * -1;
            if (fromAdmin && amount > 0) capital.client_invoices_out += amount;
            if (toAdmin && amount < 0) capital.warehouse_invoices_out += amount * -1;
            if (toAdmin && amount > 0) capital.warehouse_invoices_in += amount;
          }
          break;
      }
    }
  }

  for (const { status, medium, amount } of admin_payments) {
    if (status !== "fulfilled") continue;
    capital.net += amount;
    if (medium === "bank") {
      if (amount > 0) capital.admin_payments_bank_in += amount;
      if (amount < 0) capital.admin_payments_bank_out += amount * -1;
    }
    if (medium === "cash") {
      if (amount > 0) capital.admin_payments_cash_in += amount;
      if (amount < 0) capital.admin_payments_cash_out += amount * -1;
    }
  }

  return capital;
}

export async function getAdminPreviousStatistics(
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
  const previous_counts: AdminStatistic["data"]["previous_counts"] = [];
  const previous_capitals: AdminStatistic["data"]["previous_capitals"] = [];
  const previous_times: AdminStatistic["data"]["previous_times"] = [];

  // const ranges = getPreviousMonthsRange(statFilters.start_date ?? new Date(), monthsBack);
  const ranges = getPreviousWeeksRange(statFilters.start_date ?? new Date(), monthsBack);

  for (const { start_date, end_date } of ranges) {
    const data = (await getDashboardStatistics(
      { ...statFilters, start_date, end_date, previous: false, fresh: false },
      user,
      {}
    )) as AdminStatistic["data"];

    previous_counts.push({
      start_date,
      end_date,
      fulfilled_orders: data.count.fulfilled_orders,
      active_orders: data.count.active_orders,
      cancelled_orders: data.count.cancelled_orders,
      refused_orders: data.count.refused_orders,
      deleted_orders: data.count.deleted_orders,
      completion_rate_orders: data.count.completion_rate_orders,
    });
    previous_capitals.push({ start_date, end_date, net: data.capital.net });
    previous_times.push({ start_date, end_date, requested_to_end_orders: data.time.requested_to_end_orders });
  }

  return { previous_counts, previous_capitals, previous_times };
}

// export const getAdminWarehouseStatistics = async (currentFilter: any) => {
//   const { start_date, end_date } = processStatisticsFilter(currentFilter);

//   const warehouse_counts: AdminStatistic["data"]["warehouse_counts"] = [];
//   const warehouse_times: AdminStatistic["data"]["warehouse_times"] = [];

//   const warehouses: IUser[] = await User.find({ role: "warehouse", isMainUser: true, active: true }).lean();

//   // @ts-ignore
//   const warehouseUsers: reqUser[] = warehouses
//     .filter(us => us.role === "warehouse")
//     .map(wh => ({
//       _id: wh._id,
//       name: wh.name,
//       role: "warehouse",
//       isMainUser: true,
//       phone: wh.phone,
//       warehouse: { ...wh.warehouse!, fees: undefined },
//     }));

//   for (const user of warehouseUsers) {
//     assert(user.role === "warehouse");

//     const data = (await getDashboardStatistics(
//       { start_date, end_date, previous: false, fresh: false },
//       user,
//       {}
//     )) as WarehouseStatistics["data"];

//     warehouse_counts.push({
//       start_date,
//       end_date,
//       warehouse: { _id: user.warehouse._id, city: user.warehouse.city },
//       completion_rate_orders: data.count.completion_rate_orders,
//     });
//     warehouse_times.push({
//       start_date,
//       end_date,
//       warehouse: { _id: user.warehouse._id, city: user.warehouse.city },
//       pending_orders: data.time.pending_orders,
//       requested_to_end_orders: data.time.requested_to_end_orders,
//       awaiting_transfer_orders: data.time.awaiting_transfer_orders,
//     });
//   }

//   return { warehouse_counts, warehouse_times };
// };

// export const getAdminDelivererStatistics = async (currentFilter: any) => {
//   const { start_date, end_date } = processStatisticsFilter(currentFilter);

//   const deliverer_counts: AdminStatistic["data"]["deliverer_counts"] = [];

//   const deliverers: IUser[] = await User.find({ role: "deliverer", active: true }).lean();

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
//     assert(user.role === "deliverer");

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

// export const getAdminClientStatistics = async (currentFilter: any) => {
//   const { start_date, end_date } = processStatisticsFilter(currentFilter);

//   const client_counts: AdminStatistic["data"]["client_counts"] = [];

//   const clients: IUser[] = await User.find({ role: "client", active: true, isMainUser: true, identity_verified: true }).lean();

//   const clientUsers: reqUser[] = clients
//     .filter(us => us.role === "client")
//     .map(us => ({
//       _id: us._id,
//       name: us.name,
//       role: "client",
//       isMainUser: true,
//       phone: us.phone,
//       client: us.client!,
//     }));

//   for (const user of clientUsers) {
//     assert(user.role === "client");

//     const data = (await getDashboardStatistics(
//       { start_date, end_date, previous: false, fresh: false },
//       user,
//       {}
//     )) as ClientStatistic["data"];

//     client_counts.push({
//       start_date,
//       end_date,
//       client: { _id: user.client._id, brand: { name: user.client.brand.name } },
//       completion_rate_orders: data.count.completion_rate_orders,
//     });
//   }

//   return { client_counts };
// };
