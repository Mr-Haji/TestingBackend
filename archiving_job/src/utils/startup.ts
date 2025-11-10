import dotenv from "dotenv";
import { join } from "path";
import { closeMongoConnections, openMongoConnections } from "./mongo";

export async function startupTasks() {
  if (process.env.NODE_ENV === "development") {
    dotenv.config({
      path: join(__dirname, "..", "..", "..", ".env"),
    });
  }
  ensureEnvironment();
  await openMongoConnections();
}

async function ensureEnvironment() {
  const required = ["SRC_MONGO_URI", "DEST_MONGO_URI"];

  for (const key of required) {
    if (process.env[key]) continue;
    console.error(`Program missing value for environment variable ${key}`);
    process.exit(1);
  }
}

export async function closingTasks() {
  await closeMongoConnections();
}
