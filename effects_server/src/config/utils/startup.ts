import { connectDatabase } from "./mongo";
import { exec } from "child_process";
import { SNAPSHOT_DIR } from "../linked/constants";
import dotenv from "dotenv";
import { join } from "path";
import { connectMessageQueue } from "./rabbitmq";

export const startupTasks = async () => {
  if (process.env.NODE_ENV === "development") {
    dotenv.config({
      path: join(__dirname, "..", "..", "..", "..", ".env"),
    });
  }
  await ensureEnvironment();
  await connectDatabase();
  await connectMessageQueue();
};

async function ensureEnvironment() {
  const required = ["MONGO_URI", "CLUSTER_SECRET", "AUTH_SERVICE", "RABBITMQ_HOST"];
  for (const key of required) {
    if (process.env[key]) continue;
    console.error(`Program missing value for environment variable ${key}`);
    process.exit(1);
  }
}
