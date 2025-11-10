import Run from "@models/Run";
import { ClientSession } from "mongoose";
import Order from "../../config/linked/models/Order";
import Transfer from "../../config/linked/models/Transfer";
import Item from "../../config/linked/models/Item";
import { sendMail } from "../../config/utils/mail";

export const doubleCheckOrderTransfers = async (manual?: boolean) => {
  const job_name = "double_check_order_transfers";
  const trigger = manual ? "manual" : "auto";
  let success = true;

  let logs: string | undefined;

  console.log(`Job running: ${job_name}`);
  try {
    const orderIds = await getOrdersAwaitingTransfer();
    console.log(orderIds);
    const transferIds = await getTransfersStuckInProgress(orderIds);
    console.log(transferIds);
    if (transferIds.length > 0) await informAboutStuckTransfers(transferIds);
    logs = `informed about ${transferIds.join(", ")}`;
  } catch (error: any) {
    success = false;
    logs = error.toString();
  } finally {
    await Run.create({ job_name, success, trigger, logs });
  }

  console.log(`Job successful: ${job_name}`);
};

async function getOrdersAwaitingTransfer() {
  const twoDaysAgo = Date.now() - 1000 * 60 * 60 * 24 * 2;

  // orders that have been awaiting transfer for over two days
  const orders = await Order.find(
    {
      status: "awaiting transfer",
      $or: [{ "timestamps.awaiting_transfer": { $exists: false } }, { "timestamps.awaiting_transfer": { $lte: twoDaysAgo } }],
    },
    "_id"
  ).lean();

  return orders.map(order => order._id);
}

async function getTransfersStuckInProgress(orderIds: string[]) {
  const transfers = await Transfer.find({ status: "in progress", "order._id": { $in: orderIds } }).lean();
  const transfersWithAllItemsAlreadyScanned: string[] = [];

  for (const transfer of transfers) {
    const stuckItem = await Item.exists({ "transfer._id": transfer._id });
    if (stuckItem) continue;
    transfersWithAllItemsAlreadyScanned.push(transfer._id);
  }

  return transfersWithAllItemsAlreadyScanned;
}

async function informAboutStuckTransfers(transferIds: string[]) {
  const text = `The following transfers have been 'in progress' for 2 days or more despite none of their items still 'undergoing transfer':\n${transferIds.join(
    ", "
  )}`;
  await sendMail(text);
}
