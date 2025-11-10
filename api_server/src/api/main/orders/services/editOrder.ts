import ClientError from "@linked/errors/ClientError";
import { createEvent, getListDeliverer } from "@config/utils/misc";
import { IEvent } from "@defs/events";
import { IOrder } from "@defs/order";
import { reqUser } from "@defs/request";
import { IUser } from "@defs/user";
import Message from "@models/Message";
import Order from "@models/Order";
import { ClientSession } from "mongoose";
import {
  clearOrderDeliverer,
  reserveOrderItems,
  unreserveOrderItems,
  revertDeliveredItems,
  validateFulfilledOrderItems,
  validateInProgressOrder,
  validateOrderProducts,
  cancelTransfers,
  validateOrderCity,
  getOrderProblemMessage,
  validateSetOrderDeliverer,
  cityChangeRequiresReserve,
  validateFulfilledOrderItemsUpdated,
  unlockOrderItems,
  getAutoDeliverer,
  handleReplacedOrder,
} from "../utils";
import { chargeRefusalOrder, createOrderPayments, undoOrderPayment } from "../utils/payment";
import { processRawOrders } from "../utils/processing";
import { validateEditOrder } from "../validation/edit";
import { getFmtTimeline } from "@config/linked/utils";

export const editOrder = async (
  id: string,
  data: any,
  user: reqUser,
  session: ClientSession,
  internalData?: { event: string; related?: IEvent["related"] },
  sameSession?: boolean
): Promise<any> => {
  // inefficient to get messages
  let order = await Order.findOne({ _id: id }, undefined, { session: sameSession ? session : undefined });
  if (!order) {
    throw new ClientError(`order ${id} not found`, `Commande ${id} introuvable`);
  }
  const fields = await validateEditOrder(data, order.status, user.role, order.locked_items);

  if (typeof fields.variableProducts === "boolean") {
    order.variableProducts = fields.variableProducts;
  }

  if (fields.pinned === true) {
    const alreadyIncluded = order.pinners?.find(pinner => pinner.user_id === user._id);
    if (!alreadyIncluded) {
      order.pinners ??= [];
      order.pinners.push({ user_id: user._id, date: new Date() });
    }
  }
  if (fields.pinned === false) {
    order.pinners = order.pinners?.filter(pinner => pinner.user_id !== user._id);
  }

  if (fields.support_request) {
    const created_by = { _id: user._id, role: user.role, name: user.name };
    order.support_requests = order.support_requests || [];
    order.support_requests.push({ created_by, ...fields.support_request });
  }

  if (Array.isArray(fields.tags)) {
    let currentTags = order.tags || [];
    // check removed tags
    for (const tag of order.tags || []) {
      if ((fields.tags as unknown as string[]).includes(tag.color)) continue;
      // if not included in the new list get rid of it
      if (!["admin", "followup", "bot"].includes(user.role)) {
        throw new ClientError(`tag cannot be removed`);
      }
      currentTags = currentTags.filter(currentTag => currentTag.color !== tag.color);
    }

    // if not present in old list add it
    for (const tag of fields.tags! as unknown as string[]) {
      const isNew = !order.tags?.find(currentTag => currentTag.color === tag);
      if (!isNew) continue;
      currentTags.push({ color: tag, date: new Date() });
    }
    order.tags = currentTags;
  }

  if (typeof fields.cost === "number") {
    order.cost = fields.cost;
    order.events!.push(createEvent(user, "Order Cost Edited", "Prix de la commande modifié"));
  }

  if (typeof fields.desired_date !== "undefined") {
    if (!fields.desired_date) {
      order.desired_date = undefined;
    } else {
      const eventTextFr = fields.postponedBy == "client" ? "reporter par le client" : "programme par le livreur";
      const eventTextEn = fields.postponedBy == "client" ? "Postponed by client" : "Postponed by deliverer";
      order.events!.push(createEvent(user, eventTextEn, eventTextFr));
      order.desired_date = fields.desired_date;
    }
  }

  if (fields.target?.name) {
    order.target.name = fields.target.name;
  }
  if (fields.target?.phone) {
    order.target.phone = fields.target.phone;
  }
  if (fields.target?.address) {
    order.target.address = fields.target.address;
  }

  if (typeof fields.deliverer_id === "string") {
    if (fields.deliverer_id === "" && order.deliverer) {
      await clearOrderDeliverer(order._id, order.deliverer._id, session);
      order.deliverer = undefined;
    }
    if (fields.deliverer_id !== "") {
      if (order.deliverer && order.deliverer._id !== fields.deliverer_id)
        await clearOrderDeliverer(order._id, order.deliverer._id, session);
      order.deliverer = await validateSetOrderDeliverer(fields.deliverer_id, order, session);
    }
  }

  if (fields.products) {
    order.products = await validateOrderProducts(fields.products, order.client, user, session);
    if (order.reserved) {
      await clearOrderDeliverer(order._id, order.deliverer?._id, session);
      order.deliverer = undefined;

      // unreserve previous items;
      order.tracked_items = await unreserveOrderItems(order._id, session);
      // order.reserved = false; // setting twice doenst work with mongoose for somereason

      // reserve new ones based on city;
      const { status, reserved_items, locked_items } = await reserveOrderItems(order, user, session);
      // order.status = order.status === "pending" ? status : order.status;
      order.status = status;
      order.reserved = !!reserved_items;
      if (status === "awaiting transfer") {
        order.locked_items = locked_items;
      }
      order.events!.push(
        createEvent(user, `Order ${order.status}; Products Edited`, `Commande ${order.status}; Produits modifiés`)
      );
    } else {
      order.events!.push(createEvent(user, "Order Products Edited", "Produits de la commande modifiés"));
    }
    if (!internalData) await cancelTransfers(order._id, user, session);
  }

  if (fields.target?.city && fields.target.city !== order.target.city) {
    const old_city = order.target.city;
    order.target.city = fields.target.city;

    if (order.reserved && (await cityChangeRequiresReserve(old_city, fields.target.city))) {
      await clearOrderDeliverer(order._id, order.deliverer?._id, session);
      order.deliverer = undefined;

      // unreserve previous items;
      order.tracked_items = await unreserveOrderItems(order._id, session);
      // order.reserved = false; // setting twice doenst work with mongoose for somereason

      // reserve new ones based on city;
      const { status, reserved_items, locked_items, warehouse } = await reserveOrderItems(order, user, session);
      // order.status = order.status === "pending" ? status : order.status;
      order.status = status;
      order.reserved = !!reserved_items;
      order.warehouse = warehouse;
      if (status === "awaiting transfer") {
        order.locked_items = locked_items;
      }
      order.events!.push(
        createEvent(user, `Order ${order.status}; Target Edited`, `Commande ${order.status}; Destination modifiée`)
      );
    } else {
      order.events!.push(createEvent(user, "Order Target Changed", "Destination de la commande modifiée"));
    }
    if (!internalData) await cancelTransfers(order._id, user, session);
  }

  if (fields.reserved === false && order.reserved) {
    order.reserved = false;
    order.tracked_items = await unreserveOrderItems(order._id, session);
    order.events!.push(createEvent(user, "Order Items Unreserved", "Articles de la commande déréservés"));
  }

  if (fields.reserved === true && !order.reserved) {
    const { reserved_items } = await reserveOrderItems(order, user, session);
    if (!reserved_items) {
      throw new ClientError(`Missing Items`, `Il manque des articles pour réserver la commande`);
    }
    order.reserved = true;
    order.events!.push(createEvent(user, "Order Items Reserved", "Articles de la commande réservés"));
  }

  if (fields.reset) {
    await unreserveOrderItems(order._id, session);
    const { reserved_items, status, locked_items } = await reserveOrderItems(order, user, session);
    order.status = status;
    if (status === "awaiting transfer" || status === "awaiting pickup") {
      order.locked_items = locked_items;
    }
    order.reserved = !!reserved_items;
  }

  if (typeof fields.locked_items === "boolean") {
    if (fields.locked_items === false && order.locked_items) {
      await unlockOrderItems(order._id, user, session);
      order.locked_items = false;
      order.events!.push(createEvent(user, "Order Items Unlocked", "Articles de la commande débloqués"));
    }
  }

  if (fields.status === "draft" && order.status !== "draft") {
    let old_status = order.status;
    // @ts-ignore
    order.status = "draft";
    if (order.reserved) {
      order.tracked_items = await unreserveOrderItems(order._id, session);
      order.reserved = false;
    }

    if (old_status === "cancelled" && order.refused) {
      await undoOrderPayment(order, session);
      order.refused = false;
      order.deliverer = undefined;
    }

    if (order.deliverer) {
      await clearOrderDeliverer(order._id, order.deliverer!._id, session);
      order.deliverer = undefined;
    }
    if (old_status === "awaiting transfer") {
      // internalData meaning it came from a needed transfer cancelled or something
      if (!internalData) await cancelTransfers(order._id, user, session);
    }

    if (order.deleted) {
      // @ts-ignore
      order.deleted = false;
    }

    if (order.locked_items) {
      order.tracked_items = await unlockOrderItems(order._id, user, session);
    }

    order.events!.push(createEvent(user, "Order Draft", "Commande en brouillon"));
  }

  if (fields.status === "problem" && (order.status !== "problem" || user.role === "followup")) {
    let old_status = order.status;

    //
    // if (order.deliverer) {
    //   await clearOrderDeliverer(order._id, order.deliverer!._id, session);
    //   order.deliverer = undefined;
    // }

    if (old_status === "problem") {
      order.timeline.push(getFmtTimeline("problem"));
      order.timestamps.interrupted = new Date();
    }

    const message = new Message({
      user: {
        _id: user._id,
        role: user.role,
        name: user.role,
        image: user.image,
      },
      text: getOrderProblemMessage(),
      seen: [{ user: { _id: user._id }, date: new Date() }],
    });

    order.messages!.push(message);

    if (user.role === "client") {
      order.timestamps.last_client_message = new Date();
      order.timestamps.last_staff_message = new Date(Date.now() * 2);
    } else {
      order.timestamps.last_staff_message = new Date();
      order.timestamps.last_client_message = new Date(Date.now() * 2);
    }

    // @ts-ignore
    order.status = "problem";

    order.events!.push(createEvent(user, "Order Interrupted", "Commande injoignable"));
  }

  if (fields.status === "pending" && order.status !== "pending") {
    let old_status = order.status;

    if (order.reserved) {
      // @ts-ignore
      order.status = "pending";
      order.events!.push(createEvent(user, "Order Pending", "Commande en attente"));
    }

    if (!order.reserved) {
      // await validateOrderCity(order.target.city); // why duplicate?

      let { status, reserved_items, locked_items, warehouse } = await reserveOrderItems(order, user, session);

      if (
        status === "pending" || // wasn't pending now is pending accept
        old_status === "draft" ||
        (old_status === "awaiting pickup" && status !== old_status) // order status changed from awaiting pickup or other
      ) {
        // @ts-ignore
        order.status = status;
        order.reserved = !!reserved_items;
        order.warehouse = warehouse;
        order.events!.push(createEvent(user, `Order ${status}`, [`Commande ${status}`, internalData?.event + ""].join(" ")));

        if (old_status === "awaiting transfer" && status === "pending") {
          await cancelTransfers(order._id, user, session);
        }
      }
      if (status === "awaiting transfer" || status === "awaiting pickup") {
        order.locked_items = locked_items;
        order.warehouse = order.warehouse;
      }
    }
  }

  if (fields.status === "in progress" && order.status !== "in progress") {
    let old_status = order.status;
    // @ts-ignore
    order.status = "in progress";

    if (old_status === "fulfilled") {
      if (order.replacement_order) {
        throw new ClientError("Cannot revert order that has been replaced");
      }
      await validateOrderProducts(
        order.products.map(pr => ({
          product_id: pr.product._id,
          quantity: pr.quantity,
        })),
        order.client,
        user,
        session,
        true
      );
      // await validateOrderCity(order.target.city); // why duplicate?
      await revertDeliveredItems(order, session);
      await undoOrderPayment(order, session);
      order.reserved = true;
      //
    } else {
      if ((order.deliverer && order.deliverer._id !== user._id) || user.role !== "deliverer") {
        throw new ClientError(`${user.role} cannot initiate delivery`, `${user.role} ne peut pas lancer la livraison`);
      }
      if (!order.deliverer) {
        order.deliverer = await getListDeliverer(user);
      }
      // in case
      if (!order.reserved) throw new Error(`order is not reserved [crit]`);
      await validateInProgressOrder(order, user, session);
    }
    //
    order.events!.push(createEvent(user, "Order In Progress", "Commande en route"));
  }

  if (fields.status === "fulfilled" && order.status !== "fulfilled") {
    // @ts-ignore
    order.status = "fulfilled";

    order.deliverer ||= await getAutoDeliverer(order.warehouse!._id, order.target.city);
    const { items, products } = await validateFulfilledOrderItemsUpdated(order, fields.items || [], user, session);
    order.items = items;
    order.products = products;
    order.reserved = false;
    order.variableProducts = false;
    order.payments_made = false;
    await createOrderPayments(order, session);
    if (order.replacing_order) {
      await handleReplacedOrder(
        { replacement_order_id: order._id, replacing_order_id: order.replacing_order._id },
        session,
        user
      );
    }
    order.events!.push(createEvent(user, "Order Fulfilled", "Commande livrée"));
  }

  // duplicated in delOrder
  if (fields.status === "cancelled" && order.status !== "cancelled") {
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
  }

  if (fields.status === "refused" && !order.refused) {
    if (order.reserved) {
      order.tracked_items = await unreserveOrderItems(order._id, session);
    }
    if (order.status === "in progress") {
      // only time it can be refused right?
      await chargeRefusalOrder(order, session);
      await clearOrderDeliverer(order._id, order.deliverer!._id, session);
    }

    if (order.locked_items) {
      order.tracked_items = await unlockOrderItems(order._id, user, session);
    }

    order.status = "cancelled";
    order.reserved = false;
    // order.deliverer = undefined;
    order.refused = true;
    if (!internalData) await cancelTransfers(order._id, user, session);
    order.events!.push(createEvent(user, "Order Refused", "Commande refusée"));
  }

  if (internalData) {
    order.events!.push(createEvent(user, internalData.event, undefined, internalData.related));
    return order;
  }

  await order.save({ session });
  return (await processRawOrders([order.toObject()], user))[0];
};
