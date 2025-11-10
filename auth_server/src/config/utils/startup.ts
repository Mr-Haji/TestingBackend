import { connectDatabase } from "./mongo";
import { join } from "path";
import dotenv from "dotenv";

export const startupTasks = async () => {
  if (process.env.NODE_ENV === "development") {
    dotenv.config({
      path: join(__dirname, "..", "..", "..", "..", ".env"),
    });
  }
  await ensureEnvironment();
  await connectDatabase();
};

async function ensureEnvironment() {
  const required = ["TOKEN_SECRET", "AES_SECRET", "MONGO_URI", "REDIS_HOST", "CLUSTER_SECRET"];
  for (const key of required) {
    if (process.env[key]) continue;
    console.log(`Program missing value for environment variable ${key}`);
    process.exit(1);
  }
}
