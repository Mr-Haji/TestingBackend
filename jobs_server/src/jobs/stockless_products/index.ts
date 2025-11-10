import Item from "@models/Item";
import Product from "@models/Product";
import Run from "@models/Run";
import { ClientSession, startSession } from "mongoose";

export const deleteStocklessProducts = async (manual?: boolean) => {
  const job_name = "stockless_products";
  const trigger = manual ? "manual" : "auto";
  let success = true;
  let session: ClientSession | undefined;
  let logs: string | undefined;

  console.log(`Job running: ${job_name}`);

  try {
    session = await startSession();
    const oneMonthAgo = new Date(Date.now() - 1000 * 60 * 60 * 24 * 31);
    session.startTransaction();

    await session.commitTransaction();
  } catch (error: any) {
    success = false;
    logs = error.toString();
  } finally {
    session?.endSession();
    await Run.create({ job_name, success, trigger, logs });
  }

  console.log(`Job successful: ${job_name}`);
};
