import { ClientSession, startSession } from "mongoose";
import { reqUser } from "../../../../config/linked/types/request";
import Order from "../../../../config/linked/models/Order";
import ClientError from "../../../../config/linked/errors/ClientError";
import { getMainWarehouse, isMainCity } from "../utils";
import { addTransfer } from "../../transfers/services/addTransfer";
import { editTransfer } from "../../transfers/services/editTransfer";
import Item from "../../../../config/linked/models/Item";
import { ITransfer } from "@defs/transfer";
import { editItem } from "../../items/services/editItem";

export const createTransferBack = async (id: string, user: reqUser): Promise<ITransfer> => {
  const order = await Order.findOne({ _id: id });
  if (!order) throw new ClientError(`Order ${id} not found`);

  if (order.status === "fulfilled" && order.replacing_order) {
    try {
      const res = await createTransferBack(order.replacing_order._id, user);
      order.items_returned = true;
      await order.save();
      return res;
    } catch (err) {
      console.log(err);
      throw new ClientError(`Failed to complete transferback process`);
    }
  }

  // @ts-ignore
  if (order.status !== "cancelled" && order.status !== "draft" && !order.replacement_order) {
    throw new ClientError(`Order is not cancelled or draft`);
  }

  if (!order.locked_items) {
    throw new ClientError(`Order has no locked items`);
  }

  const mainWarehouse = await getMainWarehouse();
  if (mainWarehouse.working_cities.includes(order.target.city)) {
    throw new ClientError(`Order is in main city`);
  }
  const session = await startSession();
  session.startTransaction();

  const items = await Item.find({ "locked_order._id": order._id }, "status").lean();
  for (const item of items) {
    if (item.status === "available") continue;
    const newSession = await startSession();
    newSession.startTransaction();
    try {
      await editItem(item._id, { status: "available" }, user, newSession);
      await newSession.commitTransaction();
    } catch (err) {
      await newSession.abortTransaction();
    } finally {
      newSession.endSession();
    }
  }

  let transfer = await addTransfer(
    {
      products: order.products.map(pr => ({ product_id: pr.product._id, quantity: pr.quantity })),
      to_warehouse: mainWarehouse._id,
    },
    user,
    session,
    {
      order_id: order._id,
      alreadyLockedItems: true,
      event: "return transfer",
    }
  );
  transfer.order = undefined;
  await transfer.save({ session });
  order.items_returned = true;
  await order.save({ session });

  await session.commitTransaction();
  session.startTransaction();

  transfer = await editTransfer(transfer._id, { status: "in progress", items: items.map(it => it._id) }, user, session, {
    event: "return transfer",
  });

  await transfer.save({ session });
  await session.commitTransaction();
  session.endSession();

  return transfer;
};
