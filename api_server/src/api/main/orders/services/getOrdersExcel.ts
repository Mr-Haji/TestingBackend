import { IOrder } from "@defs/order";
import { reqUser } from "@defs/request";
import { FilterQuery, QueryOptions } from "mongoose";
import { ordersToXls } from "../utils/file";
import { getOrders } from "./getOrders";

export const getOrdersExcel = async (initialFilter: FilterQuery<IOrder> = {}, options: QueryOptions = {}, user: reqUser) => {
  options.projection = {
    status: 1,
    messages: { $slice: -1 },
    desired_date: 1,
    products: 1,
    target: 1,
    cost: 1,
    client: 1,
    timestamps: 1,
  };

  let filter: FilterQuery<IOrder> = {};
  let skipFilters = false;

  if (initialFilter.ids) {
    skipFilters = true;
    filter._id = { $in: initialFilter.ids.split(",") };
    if (user.role === "warehouse") {
      filter["warehouse._id"] = user.warehouse._id;
    }
  } else {
    filter = initialFilter;
  }

  const orders = await getOrders(filter, options, user, skipFilters);

  return ordersToXls(
    orders.map(order => ({
      _id: order._id,
      status: order.status,
      client: order.client,
      products: order.products,
      cost: order.cost,
      target: order.target,
      last_message: order.messages?.[0]?.text,
      desired_date: fmtDate(order.desired_date),
      creation_date: fmtDate(order.timestamps.created),
      updated_date: fmtDate(order.timestamps.updated),
    }))
  );
};

function fmtDate(date?: Date) {
  if (!date) return undefined;
  const d = new Date(date);
  return d.getUTCMonth() + "/" + d.getUTCDate() + "/" + d.getUTCFullYear();
}
