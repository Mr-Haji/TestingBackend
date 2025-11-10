import { IAdminPayment } from "@defs/admin_payment";
import { ICycle } from "@defs/cycle";
import { IOrder } from "@defs/order";
import AdminPayment from "@models/AdminPayment";
import Cycle from "@models/Cycle";
import Order from "@models/Order";
import e from "express";
import { FilterQuery } from "mongoose";
import Pickup from "../../../../config/linked/models/Pickup";
import { IPickup } from "../../../../config/linked/types/pickup";
import {
  AdminStatistic,
  ClientStatistic,
  DelivererStatistics,
  WarehouseStatistics,
} from "../../../../config/linked/types/statistics";
import { getWarehouseCities } from "../../../../config/utils/misc";
import { getAdminCyclesToCapital, getAdminOrdersToCount, getAdminOrdersToTime } from "./admin";
import { getClientCyclesToCapital, getClientOrdersToCount } from "./client";
import { getDelivererCyclesToCapital, getDelivererOrdersToCount, getDelivererOrdersToTime } from "./deliverer";
import { getWarehouseCyclesToCapital, getWarehouseOrdersToCount, getWarehouseOrdersToTime } from "./warehouse";

export const getClientStatistics = async (metadata: ClientStatistic["metadata"]): Promise<ClientStatistic["data"]> => {
  const { start_date, end_date, user_id, client_id } = metadata;

  // user id existsing means client user is not main
  const key = !user_id ? "client._id" : "client.user._id";
  const value = !user_id ? client_id : user_id;

  const ordersFilter: FilterQuery<IOrder> = { [key]: value, deleted: { $ne: true } };
  const cyclesFilter: FilterQuery<ICycle> = { "to.account": "client", [`to.${key}`]: value };

  // only valid if status change is reflected in timestaps.updated each time
  if (start_date) {
    ordersFilter["timestamps.updated"] = { $gte: start_date };
    cyclesFilter["timestamps.started"] = { $gte: start_date };
  }
  if (end_date) {
    ordersFilter["timestamps.updated"] ??= {};
    ordersFilter["timestamps.updated"].$lte = end_date;
    cyclesFilter["timestamps.started"] ??= {};
    cyclesFilter["timestamps.started"].$lte = end_date;
  }

  const orders = await Order.find(ordersFilter, null, {
    projection: { cost: 1, status: 1, refused: 1, earning_settled: 1 },
  }).lean();

  const cycles = await Cycle.find(cyclesFilter, "pending total").lean();

  const count = getClientOrdersToCount(orders);
  const capital = getClientCyclesToCapital(cycles, orders);

  if (user_id) {
    capital.net = 0;
    capital.gross = 0;
  }

  return {
    count,
    capital,
    previous_counts: [],
    previous_capitals: [],
  };
};

export const getAdminStatistics = async (metadata: AdminStatistic["metadata"]): Promise<AdminStatistic["data"]> => {
  const { start_date, end_date, client_id, warehouse_id, deliverer_id } = metadata;

  const orderFilters: FilterQuery<IOrder> = {};
  const pickupFilters: FilterQuery<IPickup> = { status: "fulfilled" }; // for now
  const cycleFilters: FilterQuery<ICycle> = {
    status: "paid",
    $or: [{ "to.account": "admin" }, { "from.account": "admin" }], // either to or from admin
  };

  const adminPaymentFilter: FilterQuery<IAdminPayment> = { status: "fulfilled" };

  // only valid if status change is reflected in timestaps.updated each time
  if (start_date) {
    orderFilters["timestamps.updated"] = { $gte: start_date };
    pickupFilters["timestamps.updated"] = { $gte: start_date };
    cycleFilters["timestamps.paid"] = { $gte: start_date };
    adminPaymentFilter["timestamps.created"] = { $gte: start_date };
  }
  if (end_date) {
    orderFilters["timestamps.updated"] ??= {};
    orderFilters["timestamps.updated"].$lte = end_date;

    pickupFilters["timestamps.updated"] ??= {};
    pickupFilters["timestamps.updated"].$lte = end_date;

    cycleFilters["timestamps.paid"] ??= {};
    cycleFilters["timestamps.paid"]["$lte"] = end_date;

    adminPaymentFilter["timestamps.created"] ??= {};
    adminPaymentFilter["timestamps.created"]["$lte"] = end_date;
  }

  if (client_id) {
    orderFilters["client._id"] = client_id;
    pickupFilters["client._id"] = client_id;
    cycleFilters["to.client._id"] = client_id;
    cycleFilters["to.account"] = "client";
    adminPaymentFilter["_id"] = "never";
  }

  if (warehouse_id) {
    let cities = await getWarehouseCities(warehouse_id);
    orderFilters["target.city"] = { $in: cities };
    pickupFilters["$or"] = [{ "target.city": { $in: cities } }, { "warehouse._id": warehouse_id }];
    cycleFilters["from.account"] = "warehouse";
    cycleFilters["from.warehouse._id"] = warehouse_id;
    adminPaymentFilter["_id"] = "never";
  }

  if (deliverer_id) {
    orderFilters["deliverer._id"] = deliverer_id;
    pickupFilters["deliverer._id"] = deliverer_id;
    cycleFilters["_id"] = "never";
    adminPaymentFilter["_id"] = "never";
  }

  const orders = await Order.find(orderFilters, null, {
    projection: { status: 1, refused: 1, deleted: 1, timestamps: 1, timeline: 1 },
  }).lean();
  const pickups = await Pickup.find(pickupFilters, null, {
    projection: { status: 1 },
  }).lean();
  const cycles = await Cycle.find(cycleFilters, null, {
    projection: { "to.account": 1, "from.account": 1, total: 1, pending: 1, payments: 1 },
  }).lean();
  const admin_payments = await AdminPayment.find(adminPaymentFilter, null, {
    projection: { medium: 1, status: 1, amount: 1 },
  }).lean();

  const count = getAdminOrdersToCount(orders, pickups);
  const time = getAdminOrdersToTime(orders);
  const capital = getAdminCyclesToCapital(cycles, admin_payments);

  return {
    count,
    time,
    capital,
  };
};

export const getWarehouseStatistics = async (metadata: WarehouseStatistics["metadata"]): Promise<WarehouseStatistics["data"]> => {
  const { start_date, end_date, warehouse_id } = metadata;

  const working_cities = await getWarehouseCities(warehouse_id);
  const ordersFilter: FilterQuery<IOrder> = { "target.city": { $in: working_cities }, deleted: { $ne: true } };
  const cyclesFilter: FilterQuery<ICycle> = {
    $or: [
      { "to.account": "warehouse", "to.warehouse._id": warehouse_id },
      { "from.account": "warehouse", "from.warehouse._id": warehouse_id },
    ],
  };

  // only valid if status change is reflected in timestaps.updated each time
  if (start_date) {
    ordersFilter["timestamps.updated"] = { $gte: start_date };
    cyclesFilter["timestamps.started"] = { $gte: start_date };
  }
  if (end_date) {
    ordersFilter["timestamps.updated"] ??= {};
    ordersFilter["timestamps.updated"].$lte = end_date;
    cyclesFilter["timestamps.started"] ??= {};
    cyclesFilter["timestamps.started"].$lte = end_date;
  }

  const orders = await Order.find(ordersFilter, null, {
    projection: { cost: 1, status: 1, refused: 1, timestamps: 1, timeline: 1 },
  }).lean();

  const cycles = await Cycle.find(cyclesFilter, "pending total from to").lean();

  const count = getWarehouseOrdersToCount(orders);
  const time = getWarehouseOrdersToTime(orders);
  const capital = getWarehouseCyclesToCapital(cycles);
  return {
    count,
    time,
    capital,
  };
};

export const getDelivererStatistics = async (metadata: DelivererStatistics["metadata"]): Promise<DelivererStatistics["data"]> => {
  const { start_date, end_date, deliverer_id } = metadata;

  const ordersFilter: FilterQuery<IOrder> = { "deliverer._id": deliverer_id, deleted: { $ne: true } };
  const cyclesFilter: FilterQuery<ICycle> = { "from.account": "deliverer", "from.deliverer._id": deliverer_id };

  // only valid if status change is reflected in timestaps.updated each time
  if (start_date) {
    ordersFilter["timestamps.updated"] = { $gte: start_date };
    cyclesFilter["timestamps.started"] = { $gte: start_date };
  }
  if (end_date) {
    ordersFilter["timestamps.updated"] ??= {};
    ordersFilter["timestamps.updated"].$lte = end_date;
    cyclesFilter["timestamps.started"] ??= {};
    cyclesFilter["timestamps.started"].$lte = end_date;
  }

  const orders = await Order.find(ordersFilter, null, {
    projection: { cost: 1, status: 1, refused: 1, timestamps: 1, timeline: 1 },
  }).lean();

  const cycles = await Cycle.find(cyclesFilter, "pending total from to").lean();

  const count = getDelivererOrdersToCount(orders);
  const time = getDelivererOrdersToTime(orders);
  const capital = getDelivererCyclesToCapital(cycles, orders);
  return {
    count,
    capital,
    time,
  };
};
