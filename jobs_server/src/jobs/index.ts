import { scheduleJob } from "node-schedule";
import { backupDatabase } from "./backup_db";
import { doubleCheckOrderTransfers } from "./doublecheck_order_transfers";
import { pruneStats } from "./prune_stats";
import { removeOldTagsandPinners } from "./rm_pinners_tags";
import { createTransfersBack } from "./transfer_back";
import { deleteUnusedItems } from "./unused_items";
import { chargeWarehousingFee } from "./warehousing_fee";


export const startCronJobs = async () => {
  // 2 am daily
  scheduleJob("warehousing_fee", "0 2 * * *", () => chargeWarehousingFee());

  // 4 am daily - Supabase sync
  // NOTE: Supabase sync is now handled by Kubernetes CronJob (sync-cronjob)
  // The sync_server runs as a containerized job in the production namespace
  // See: backend/sync_server/k8s-job.yaml for configuration

  // 13 of every month 1 am
  // scheduleJob("transfer_back", "0 1 13 * *", () => createTransfersBack());

  // 28 of every month 1 am
  // scheduleJob("transfer_back", "0 1 28 * *", () => createTransfersBack());

  // every hour
  scheduleJob("backup_db", "0 6-23 * * *", () => backupDatabase(false, "hourly"));

  // every night
  scheduleJob("backup_db", "0 3 * * *", () => backupDatabase(false, "nightly"));

  // every 3 days at 1 am
  scheduleJob("unused_items", "0 1 */3 * *", () => deleteUnusedItems());

  // every 7 days at 4 am
  scheduleJob("rm_pinners_tags", "0 4 */7 * *", () => removeOldTagsandPinners());

  // every 3 hours
  scheduleJob("prune_stats", "0 */3 * * *", () => pruneStats());

  // every 5 am every other day
  scheduleJob("double_check_order_transfers", "0 5 */2 * *", () => doubleCheckOrderTransfers());

  console.log("cron jobs running ...");
};

/*
 const job_name = "warehousing_fee";
  const trigger = manual ? "manual" : "auto";
  let success = true;
  let session: ClientSession | undefined;
  let logs: string | undefined;

  console.log(`Job running: ${job_name}`);
  try {
    session = await startSession();
    session.startTransaction();
    await session.commitTransaction();
  } catch (error) {
    success = false;
    logs = error.toString();
  } finally {
    session?.endSession();
    await Run.create({ job_name, success, trigger, logs });
  }

  console.log(`Job successful: ${job_name}`);
  */
