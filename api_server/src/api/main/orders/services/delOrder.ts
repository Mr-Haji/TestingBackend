import ClientError from "@linked/errors/ClientError";
import { reqUser } from "@defs/request";
import Order from "@models/Order";
import { IEvent } from "@defs/events";
import { ClientSession } from "mongoose";
import { editOrder } from "./editOrder";
import { cancelTransfers, clearOrderDeliverer, unlockOrderItems, unreserveOrderItems } from "../utils";
import { createEvent } from "../../../../config/utils/misc";

export const delOrder = async (
  id: string,
  user: reqUser,
  session: ClientSession,
  internalData?: { event: string; related?: IEvent["related"] }
) => {
  let order = await Order.findOne({ _id: id });
  if (!order) throw new ClientError(`order ${id} not found`, `Commande ${id} introuvable`);

  // duplicated in editOrder
  if (order.status !== "cancelled") {
    if (order.reserved) {
      order.tracked_items = await unreserveOrderItems(order._id, session);
    }
    if (order.status === "in progress") {
      await clearOrderDeliverer(order._id, order.deliverer!._id, session);
    }
    if (order.locked_items) {
      order.tracked_items = await unlockOrderItems(order._id, user, session);
    }
    // @ts-ignore
    order.status = "cancelled";
    order.reserved = false;
    // don't remove deliverer if hes the one that cancelled it.
    if (user.role !== "deliverer") order.deliverer = undefined;
    if (!internalData) await cancelTransfers(order._id, user, session);
    order.events!.push(createEvent(user, "Order Cancelled", "Commande annulée"));
  } else {
    order.events!.push(createEvent(user, "Order Deleted", "Commande suprimmé"));
  }

  order.deleted = true;
  await order.save({ session });
};
