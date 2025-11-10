import Item from "@models/Item";
import Product from "@models/Product";
import Run from "@models/Run";
import mongoose, { ClientSession, startSession } from "mongoose";

export const removeOldTagsandPinners = async (manual?: boolean) => {
  const job_name = "rm_pinners_tags";
  const trigger = manual ? "manual" : "auto";
  let success = true;

  let logs: string | undefined;

  console.log(`Job running: ${job_name}`);

  try {
    const fifteenDaysAgo = new Date(Date.now() - 1000 * 60 * 60 * 24 * 15);
    await deleteOldTags(fifteenDaysAgo);
    await deleteOldPinners(fifteenDaysAgo);
  } catch (error: any) {
    success = false;
    logs = error.toString();
  } finally {
    await Run.create({ job_name, success, trigger, logs });
  }

  console.log(`Job successful: ${job_name}`);
};

async function deleteOldTags(date: Date) {
  console.log("START: delete old tags");

  const models = ["orders", "pickups", "transfers", "users"];

  for (const model of models) {
    const key = model === "users" ? "client.tags" : "tags";

    const res = await mongoose.connection.db
      .collection(model)
      .updateMany({ [`${key}.date`]: { $lte: date } }, { $pull: { [key]: { date: { $lte: date } } } });

    console.log(res.result);
  }

  console.log("END: delete old tags");
}

async function deleteOldPinners(date: Date) {
  console.log("START: remove old pinners");
  const models = ["orders", "pickups", "transfers", "containers"];

  for (const model of models) {
    const res = await mongoose.connection.db
      .collection(model)
      .updateMany({ "pinners.date": { $lte: date } }, { $pull: { pinners: { date: { $lte: date } } } });

    console.log(res.result);
  }

  console.log("END: remove old pinners");
}
