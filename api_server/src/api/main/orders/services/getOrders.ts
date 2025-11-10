import { IOrder } from "@defs/order";
import { reqUser } from "@defs/request";
import Order from "@models/Order";
import Transfer from "@models/Transfer";
import { FilterQuery, QueryOptions } from "mongoose";
import { processOrderOptions, processOrdersFilter, processRawOrders } from "../utils/processing";

export const getOrders = async (
  filter: FilterQuery<IOrder> = {},
  options: QueryOptions = {},
  user: reqUser,
  skipFilters?: boolean
) => {
  options.projection ??= { events: { $slice: -1 }, messages: { $slice: -1 } };

  if (!skipFilters) {
    filter = await processOrdersFilter(filter, user);
  }

  options = await processOrderOptions(options, user);

  const orders = await Order.find(filter, undefined, options).lean();
  
  // Fetch the transfer for each order where status is awaiting transfer.
  for (const order of orders) {
    if (order.status === "awaiting transfer") {
      const transfer = await Transfer.findOne({ order: { _id: order._id } });
      (order as any).transfer = transfer;
    }
  }
  
  return await processRawOrders(orders, user);
};
