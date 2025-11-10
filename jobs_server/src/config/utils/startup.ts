import { exec } from "child_process";
import { BACKUPS_DIR } from "@config/linked/constants";
import { connectDatabase } from "./mongo";
import dotenv from "dotenv";
import { join } from "path";

export const startupTasks = async () => {
  if (process.env.NODE_ENV === "development") {
    dotenv.config({
      path: join(__dirname, "..", "..", "..", "..", ".env"),
    });
  }
  await ensureEnvironment();
  await connectDatabase();
  await ensureFolders();
};

async function ensureEnvironment() {
  const required = ["MONGO_URI", "REDIS_HOST", "AUTH_SERVICE", "SMTP_EMAIL", "SMTP_PASSWORD", "EMAIL_RECIPIENTS"];
  for (const key of required) {
    if (process.env[key]) continue;
    console.log(`Program missing value for environment variable ${key}`);
    process.exit(1);
  }
}

async function ensureFolders() {
  return new Promise((resolve, reject) => {
    exec(`mkdir -p  ${BACKUPS_DIR}`, (err, stdout, sterr) => {
      if (err) throw err;
      resolve(true);
    });
  });
}
