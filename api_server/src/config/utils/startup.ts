import { connectDatabase } from "./mongo";
import { genString } from "@config/linked/utils";
import User from "@models/User";
import { hashString } from "@modulesB/auth/utils/encryption";
import { exec } from "child_process";
import { SNAPSHOT_DIR } from "../linked/constants";
import dotenv from "dotenv";
import { internalFetch } from "@config/linked/utils";
import { join } from "path";
import { cacheImportantData } from "@config/cache";
import { connectMessageQueue } from "./rabbitmq";

export const startupTasks = async () => {
  console.log(join(__dirname, "..", "..", "..", "..", ".env"));
  if (process.env.NODE_ENV === "development") {
    dotenv.config({
      path: join(__dirname, "..", "..", "..", "..", ".env"),
    });
  }
  await ensureEnvironment();
  await connectDatabase();
  await connectMessageQueue();
  await ensureFolders();
  await ensureSuperuser();
  await pingImageService();
  await pingEffectsService();
  await pingAuthService();
  await pingPrintService();
  await cacheImportantData();
};

async function ensureEnvironment() {
  const required = [
    "TOKEN_SECRET",
    "AES_SECRET",
    "MONGO_URI",
    "TWILIO_ACCOUNT_SID",
    "TWILIO_SERVICE_SID",
    "TWILIO_AUTH_TOKEN",
    "ONESIGNAL_APP_ID",
    "ONESIGNAL_API_KEY",
    "CLUSTER_SECRET",
    "IMAGE_SERVICE",
    "EFFECTS_SERVICE",
    "AUTH_SERVICE",
    "PRINT_SERVICE",
    "RABBITMQ_HOST",
  ];
  for (const key of required) {
    if (process.env[key]) continue;
    console.error(`Program missing value for environment variable ${key}`);
    process.exit(1);
  }
}

async function ensureSuperuser() {
  const exists = await User.exists({ role: "admin" });
  console.log("admin user exists",exists);
  if (exists) return;
  const random_password = genString("", 20);
  await User.create({
    name: "Admin",
    email: "admin@livo.com",
    password: await hashString(random_password),
    phone: "0000000000",
    role: "admin",
    admin: {},
    isMainUser: true,
  });
  console.log(`\n No Admin found \n Created The following: \n Email: admin@livo.ma \n Password: ${random_password}\n`);
}

async function ensureFolders() {
  // if (process.env.APP_ENV === "production") return;
  return new Promise((resolve, reject) => {
    exec(`mkdir -p  ${SNAPSHOT_DIR}`, (err, stdout, sterr) => {
      if (err) throw err;
      resolve(true);
    });
  });
}

async function pingEffectsService() {
  const response = await internalFetch(`http://${process.env.EFFECTS_SERVICE}:8080/ping`, undefined, true);
  if (response.error) {
    console.log(response.error);
    console.log("Failed to ping Effects Service");
    process.exit(1);
  }
}

async function pingImageService() {
  const response = await internalFetch(`http://${process.env.IMAGE_SERVICE}:8080/ping`, undefined, true);
  if (response.error) {
    console.log(response.error);
    console.log("Failed to ping Image Service");
    process.exit(1);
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

async function pingPrintService() {
  const response = await internalFetch(`http://${process.env.PRINT_SERVICE}/ping`, undefined, true);
  if (response.error) {
    console.log(response.error);
    console.log("Failed to ping Print Service");
    process.exit(1);
  }
}
