import Run from "@models/Run";
import { exec } from "child_process";
import { BACKUPS_DIR } from "@config/linked/constants";
import { connection } from "mongoose";

export const pruneStats = async (manual?: boolean, frequency?: string) => {
  const job_name = "prune_stats";
  const trigger = manual ? "manual" : "auto";
  let success = true;

  let logs: string | undefined;

  console.log(`Job running: ${job_name}`);
  try {
    logs = await pruneStatistics();
  } catch (error: any) {
    success = false;
    logs = error.toString();
  } finally {
    await Run.create({ job_name, success, trigger, logs });
  }

  console.log(`Job successful: ${job_name}`);
};

async function pruneStatistics() {
  const now = new Date();
  const { connection: _, ...rest } = await connection.db
    .collection("statistics")
    .deleteMany({ "timestamps.expires_at": { $gte: now } });

  return JSON.stringify(rest);
}
