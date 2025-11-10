import { reqUser } from "@defs/request";
import Order from "@models/Order";
import { FilterQuery, QueryOptions } from "mongoose";
import { IOrder } from "../../../../config/linked/types/order";
import { processOrderOptions, processOrdersFilter, processRawOrders } from "../utils/processing";
import { validateGetOrderUpdates } from "../validation/get";

export const getOrderUpdates = async (data: any, user: reqUser) => {
  const fields = await validateGetOrderUpdates(data);

  const options: QueryOptions = { projection: fields.fields.join(" ") };
  const filter = await processOrdersFilter({ _id: { $in: fields.order_ids } }, user);

  const orders = await Order.find(filter, undefined, options).lean();
  return await processRawOrders(orders, user);
};
