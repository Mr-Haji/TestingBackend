import Order from "@models/Order";
import { reqUser } from "@defs/request";
import { IOrderTrace } from "@config/linked/types/order";

export const updateOrderTrace = async (orderId: string, traceData: Omit<IOrderTrace, 'timestamp'>, user: reqUser) => {
  const order = await Order.findOneAndUpdate(
    { _id: orderId },
    { 
      $push: { 
        traces: {
          ...traceData,
          timestamp: new Date()
        }
      }
    },
    { 
      new: true,
      upsert: false
    }
  ).lean();

  if (!order) {
    throw new Error("Order not found");
  }

  return order;
}; 