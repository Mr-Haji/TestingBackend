import { startSession } from "mongoose";
import { ITransfer } from "../linked/types/transfer";
import { editOrder } from "../../api/main/orders/services/editOrder";
import Transfer from "../linked/models/Transfer";
import { editContainer } from "@modulesA/containers/services/editContainer";
import Item from "@models/Item";
import { IItem } from "@defs/item";
import { handleItemAvailable } from "./item";
import { getSideEffectsBot } from "@config/utils/misc";
import { transferFulfilledArgs } from "../linked/types/effects";

export const handleTransferFulfilled = async ({ transfer_id, container_id, items, order_id }: transferFulfilledArgs) => {
  await handleTransferContainer(container_id);
  if (order_id) await handleTransferOrder(order_id);
  else await handleTransferNoOrder(items);
};

async function handleTransferOrder(order_id: string, retriesLeft = 3): Promise<void> {
  // handled by effects
  // const bot = await getSideEffectsBot();
  // const session = await startSession();
  // let requiresRetry = false;
  // try {
  //   session.startTransaction();
  //   const order = await editOrder(order_id, { status: "pending" }, bot, session, {
  //     event: "Transfer Fulfilled",
  //   });
  //   await order.save({ session });
  //   await session.commitTransaction();
  // } catch (err) {
  //   console.log(`failed to handle side effect of fulfilled transfer`, err);
  //   // prettier-ignore
  //   try { await session.abortTransaction(); } catch (error) {console.log(error);}
  //   //
  //   if ((err as any).message.includes("MongoError: WriteConflict")) requiresRetry = true;
  // } finally {
  //   session.endSession();
  // }
  // if (requiresRetry && retriesLeft > 0) return handleTransferOrder(order_id, retriesLeft - 1);
}

async function handleTransferContainer(container_id: string) {
  const bot = await getSideEffectsBot();
  // find a transfer that is not fulfilled or is fulfilled but not integral
  const anotherTransfer = await Transfer.exists({
    "container._id": container_id,
    $or: [{ status: { $ne: "fulfilled" } }, { status: "fulfilled", integral: { $ne: true } }],
  });
  if (anotherTransfer) return;
  const session = await startSession();

  try {
    session.startTransaction();

    await editContainer(container_id, { status: "resolved" }, bot, session, {
      event: "Transfer Fulfilled",
    });

    await session.commitTransaction();
  } catch (err) {
    console.log(`failed to handle side effect of fulfilled transfer`, err);
    // prettier-ignore
    try { await session.abortTransaction(); } catch (error) {console.log(error);}
  } finally {
    session.endSession();
  }
}

async function handleTransferNoOrder(transfer_items: ITransfer["items"]) {
  const uniqueProductItems: IItem[] = [];
  for (const transfer_item of transfer_items!) {
    const isUniqueProduct = !uniqueProductItems.some(it => it.product._id === transfer_item.product._id);
    if (!isUniqueProduct) continue;
    const item = await Item.findOne({ _id: transfer_item._id }).lean();
    if (!item) {
      console.error(`transfer fulfilled with nonexistant item ${transfer_item._id}`);
      continue;
    }
    uniqueProductItems.push(item);
  }
  const items = await Item.find({ _id: { $in: uniqueProductItems.map(it => it._id) } }, "product._id warehouse._id");
  for (const item of items) {
    await handleItemAvailable({ item_id: item._id, product_id: item.product._id, warehouse_id: item.warehouse!._id });
  }
}
