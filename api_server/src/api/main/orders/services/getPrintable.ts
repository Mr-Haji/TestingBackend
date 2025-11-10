import { FilterQuery } from "mongoose";
import Item from "../../../../config/linked/models/Item";
import Order from "../../../../config/linked/models/Order";
import { IItem } from "../../../../config/linked/types/item";
import { IOrder } from "../../../../config/linked/types/order";
import { reqUser } from "../../../../config/linked/types/request";
import { filterOutPrintedOrders } from "@modulesA/containers/utils";

export const getPrintableOrders = async (filter: FilterQuery<IOrder> = {}, user: reqUser) => {
  filter.status = "awaiting pickup";
  filter["locked_items"] = true;

  if (user.role === "client") {
    filter["client._id"] = user.client._id;
  }
  if (user.role === "warehouse") {
    if (!user.warehouse.main) return [];
  }

  const { noPrintedOrders, ...options } = filter;

  let orders: IOrder[] = await Order.find(options, "_id").lean();
  const items: IItem[] = await Item.find({ "locked_order._id": { $in: orders.map(or => or._id) } }, "locked_order").lean();

  if (noPrintedOrders) {
    const notPrintedOrders = await filterOutPrintedOrders(
      orders.map(or => or._id),
      user._id
    );

    orders = orders.filter(or => notPrintedOrders.includes(or._id));
  }

  return orders.map(order => ({
    order_id: order._id,
    items: items.filter(it => it.locked_order?._id === order._id).map(item => item._id),
  }));
};

// export const getOrders = async (
//     filter: FilterQuery<IOrder> = {},
//     options: QueryOptions = {},
//     user: reqUser,
//     skipFilters?: boolean
//   ) => {
//     options.projection ??= { events: { $slice: -1 }, messages: { $slice: -1 } };

//     if (!skipFilters) {
//       filter = await processOrdersFilter(filter, user);
//     }

//     options = await processOrderOptions(options, user);

//     const orders = await Order.find(filter, undefined, options).lean();
//     return await processRawOrders(orders, user);
//   };
