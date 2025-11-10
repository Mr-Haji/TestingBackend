import { model, Document } from "mongoose";
import { orderSchema, IOrder } from "../types/order";
import { getFmtTimeline } from "../utils";

orderSchema.pre("save", function () {
  const order: IOrder & Document = this;
  const changes = order.getChanges();

  const now = new Date();

  if (changes["$set"]?.deleted === true) {
    order.timestamps.deleted = now;
  }
  const new_status = changes["$set"]?.status;
  if (!new_status) return;

  order.timestamps.updated = now;
  order.timeline.push(getFmtTimeline(new_status));

  switch (new_status) {
    case "draft":
      if (order.isNew) break;
      order.timestamps.redrafted = now;
      break;
    case "pending":
      order.timestamps.requested = now;
      break;
    case "problem":
      order.timestamps.interrupted = now;
      break;
    case "in progress":
      order.timestamps.started = now;
      break;
    case "fulfilled":
      order.timestamps.fulfilled = now;
      break;
    case "cancelled":
      order.timestamps.cancelled = now;
      break;
    case "awaiting pickup":
      order.timestamps.awaiting_pickup = now;
      break;
    case "awaiting transfer":
      order.timestamps.awaiting_transfer = now;
      break;
  }
});

const Order = model<IOrder>("order", orderSchema);

export default Order;
