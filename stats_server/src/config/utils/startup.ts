import { connectDatabase } from "./mongo";
import { join } from "path";
import dotenv from "dotenv";
import { internalFetch } from "@config/linked/utils";
import { executeOperation } from "../../operation";

export const startupTasks = async () => {
  if (process.env.NODE_ENV === "development") {
    dotenv.config({
      path: join(__dirname, "..", "..", "..", "..", ".env"),
    });
  }
  await ensureEnvironment();
  await connectDatabase();

  if (process.env.MODE === "operation") {
    await executeOperation();
    console.log("compelete");
    process.exit(0);
  }

  await pingAuthService();
};

async function ensureEnvironment() {
  const required = ["MONGO_URI", "CLUSTER_SECRET", "AUTH_SERVICE"];
  const optional = ["ARCHIVE_MONGO_URI", "MODE"];

  for (const key of required) {
    if (process.env[key]) continue;
    console.log(`Program missing value for environment variable ${key}`);
    process.exit(1);
  }

  for (const key of optional) {
    if (process.env[key]) continue;
    console.log(`Program missing value for optional environment variable ${key}`);
  }
}

async function pingAuthService() {
  const response = await internalFetch(`http://${process.env.AUTH_SERVICE}/ping`, undefined, true);
  if (response.error) {
    console.log(response.error);
    console.log("Failed to ping Auth Service");
    process.exit(1);
  }
}
