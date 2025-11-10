import dotenv from "dotenv";
import { join } from "path";

export const startupTasks = async () => {
  if (process.env.NODE_ENV === "development") {
    dotenv.config({
      path: join(__dirname, "..", "..", "..", "..", ".env"),
    });
  }
  await ensureEnvironment();
};

async function ensureEnvironment() {
  const required = ["CLUSTER_SECRET"];
  for (const key of required) {
    if (process.env[key]) continue;
    console.log(`Program missing value for environment variable ${key}`);
    process.exit(1);
  }
}
