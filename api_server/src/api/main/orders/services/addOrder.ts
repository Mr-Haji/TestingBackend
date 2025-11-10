import { createEvent, getDocumentClient } from "@config/utils/misc";
import { reqUser } from "@defs/request";
import Message from "@models/Message";
import Order from "@models/Order";
import { startSession } from "mongoose";
import { validateTargetPhone, validateOrderCity, validateOrderProducts, validateReplacingOrder } from "../utils";
import { validateAddOrder } from "../validation/add";
import { editOrder } from "./editOrder";
import { ORDER_API_VERSION } from "../../../../config/linked/types/order";

export const addOrder = async (data: any, user: reqUser) => {
  if (user.role !== "client") {
    throw new Error(`role ${user.role} not allowed`);
  }

  // if (!user.identity_verified) {
  //   throw new ClientError("user not verified", "Utilisateur non vérifié");
  // }

  const fields = await validateAddOrder(data, user.client.lock_items);

  const client_user = await getDocumentClient(user);
  const session = await startSession();
  session.startTransaction();

  const products = await validateOrderProducts(fields.products, client_user, user, session, fields.forceProducts);

  await validateTargetPhone(client_user._id, fields.target.phone, fields.confirm_text);

  const order = new Order({
    products,
    target: fields.target,
    cost: fields.cost,
    desired_date: fields.desired_date,
    openable: fields.openable,
    status: "draft",
    reserved: false,
    client: client_user,
    variableProducts: !!client_user.upsell,
    api_version: ORDER_API_VERSION,
  });

  order.events = [createEvent(user, "Order Created", "Commande créée")];

  if (fields.comment) {
    const message = new Message({
      user: { _id: user._id, role: user.role, name: user.role, image: user.image },
      text: fields.comment,
      seen: [{ user: { _id: user._id }, date: new Date() }],
    });
    order.messages = [message];
    if (user.role === "client") {
      order.timestamps.last_client_message = new Date();
      order.timestamps.last_staff_message = new Date(Date.now() * 2);
    } else {
      order.timestamps.last_staff_message = new Date();
      order.timestamps.last_client_message = new Date(Date.now() * 2);
    }
  }

  if (fields.replacing_order_id) {
    order.replacing_order = await validateReplacingOrder(fields.replacing_order_id, order.client._id);
  }

  await order.save({ session });
  await session.commitTransaction();
  session.endSession();

  if (fields.status === "pending") {
    const session = await startSession();
    session.startTransaction();
    try {
      const res = await editOrder(order._id, { status: "pending" }, user, session);
      await session.commitTransaction();
      return res;
    } catch (err) {
      // prettier-ignore
      try { await session.abortTransaction(); } catch (error) {console.log(error);}
      throw err;
    } finally {
      session.endSession();
    }
  }

  return order;
};
