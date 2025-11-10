import Run from "@models/Run";
import { exec } from "child_process";
import { BACKUPS_DIR } from "@config/linked/constants";

export const backupDatabase = async (manual?: boolean, frequency?: string) => {
  const job_name = "backup_db";
  const trigger = manual ? "manual" : "auto";
  let success = true;

  let logs: string | undefined;

  console.log(`Job running: ${job_name}`);
  try {
    await createFile(trigger, frequency);
  } catch (error: any) {
    success = false;
    logs = error.toString();
  } finally {
    await Run.create({ job_name, success, trigger, logs });
  }

  console.log(`Job successful: ${job_name}`);
};

async function createFile(trigger: string, frequency = "-") {
  const name = `backup.${trigger}-${frequency}.db`;

  return new Promise((resolve, reject) => {
    exec(
      `mongodump --forceTableScan --uri="${process.env.MONGO_URI!}" --archive=${BACKUPS_DIR}/${name!}`,
      (err, stderr, stdout) => {
        if (err) {
          console.log("failed to create backup");
          return reject(err);
        }
        if (stderr) {
          // for some reason stdout and stderr are flipped
          return reject(stderr);
        }

        console.log("backup created: " + stdout);
        resolve(name);
      }
    );
  });
}
