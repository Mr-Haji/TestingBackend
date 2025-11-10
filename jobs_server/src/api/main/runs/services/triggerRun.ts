import ClientError from "@config/linked/errors/ClientError";
import { reqUser } from "@defs/request";
import { checkKeyExists, setCacheExp } from "../../../../config/utils/redis";
import { backupDatabase } from "../../../../jobs/backup_db";
import { doubleCheckOrderTransfers } from "../../../../jobs/doublecheck_order_transfers";
import { runFixit } from "../../../../jobs/fixit";
import { createTransfersBack } from "../../../../jobs/transfer_back";
import { chargeWarehousingFee } from "../../../../jobs/warehousing_fee";
import { validateTriggerRun } from "../validation/trigger";

export const triggerRun = async (job_name: string, user: reqUser, queryParams: any) => {
  const recognizedNames = ["backup_db", "transfer_back", "warehousing_fee", "fixit", "double_check_order_transfers"];

  job_name = await validateTriggerRun(user.role, job_name);

  switch (job_name) {
    case "backup_db":
      backupDatabase(true)
        .then(() => console.log("Job ran", job_name))
        .catch(() => console.error("Job run failed ", job_name));
      break;
    case "transfer_back":
      if (user.role === "warehouse") {
        if (user.warehouse.main === true) throw new ClientError(`Main warehouse cannot initiate transfer back to itself`);
        const cache_key = `warehouse:${user.warehouse._id}:manual:transfer_back`;

        const recentlyRequested = await checkKeyExists(cache_key);
        if (recentlyRequested) throw new ClientError(`transfer back has been recently requested`);

        queryParams.from_warehouse_id = user.warehouse._id;

        // 5 minutes ?
        // await setCacheExp(cache_key, 1000 * 60 * 5, {});
      }

      createTransfersBack(true, queryParams.from_warehouse_id)
        .then(() => console.log("Job ran", job_name))
        .catch(() => console.error("Job run failed ", job_name));
      break;
    case "warehousing_fee":
      chargeWarehousingFee(true)
        .then(() => console.log("Job ran", job_name))
        .catch(() => console.error("Job run failed ", job_name));
      break;
    case "fixit":
      runFixit(queryParams.step)
        .then(() => console.log("Job ran", job_name))
        .catch(() => console.error("Job run failed ", job_name));
      break;
    case "double_check_order_transfers":
      doubleCheckOrderTransfers(queryParams.step)
        .then(() => console.log("Job ran", job_name))
        .catch(() => console.error("Job run failed ", job_name));
      break;
    default:
      throw new ClientError(
        `Job ${job_name} not recognized, acceptable are ${JSON.stringify(recognizedNames)}`,
        `Job non reconnu, acceptable sont ${JSON.stringify(recognizedNames)}`
      );
  }
  return job_name;
};
