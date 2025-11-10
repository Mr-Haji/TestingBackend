import { startSession } from "mongoose";
import { IOrder } from "../linked/types/order";
import { editOrder } from "../../api/main/orders/services/editOrder";
import Order from "../linked/models/Order";
import { getSideEffectsBot } from "@config/utils/misc";
import { getWarehouseData } from "@config/cache/warehouse";
import { pickupFulfilledArgs } from "../linked/types/effects";

export const handlePickupFulfilled = async ({ products, warehouse_id, pickup_id }: pickupFulfilledArgs) => {
  const bot = await getSideEffectsBot();

  const warehouse_data = await getWarehouseData(warehouse_id);
  if (!warehouse_data) {
    console.log(`warehouse ${warehouse_id} not found.`);
    return;
  }

  const product_ids = products!.map(pr => pr.product._id);

  // first orders in the city itself to avoid long transfers ?
  const orders: IOrder[] = await Order.find(
    {
      status: "awaiting pickup",
      "products.product._id": { $in: product_ids },
      "target.city": { $in: warehouse_data.working_cities },
    },
    "_id"
  ).lean();

  if (warehouse_data.main) {
    const moreOrders = await Order.find(
      {
        _id: { $nin: orders.map(order => order._id) },
        status: "awaiting pickup",
        "products.product._id": { $in: product_ids },
      },
      "_id"
    ).lean();

    orders.push(...moreOrders);
  }

  const session = await startSession();

  for (const { _id } of orders) {
    session.startTransaction();
    try {
      const order = await editOrder(_id, { status: "pending" }, bot, session, {
        event: "Order sent to delivery; Pickup completed",
        related: `pickup ${pickup_id}`,
      });
      if (order.status === "awaiting pickup") {
        // prettier-ignore
        try { await session.abortTransaction(); } catch (error) {console.log(error);}
        continue;
      }
      await order.save({ session });
      await session.commitTransaction();
    } catch (err) {
      console.log(`failed to edit 'awaiting pickup' order as a side effect of pickup`);
      console.log(err);
      // prettier-ignore
      try { await session.abortTransaction(); } catch (error) {console.log(error);}
    }
  }

  session.endSession();
};
