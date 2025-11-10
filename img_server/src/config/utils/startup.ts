// import { v2 as cloudinary } from "cloudinary";
import { join } from "path";
import { accessSync, access, constants } from "fs";
import dotenv from "dotenv";
import { validateS3Connection } from "./s3";

export const startupTasks = async () => {
  if (process.env.NODE_ENV === "development") {
    dotenv.config({
      path: join(__dirname, "..", "..", "..", "..", ".env"),
    });
  }

  await ensureEnvironment();
  if (["1", "true", "yes"].includes(process.env.USE_TLS + "")) await ensureCertificates();
  // initCloudinary();
  await validateS3Connection();
};

async function ensureEnvironment() {
  const required = [
    "APP_ENV",
    "CLUSTER_SECRET",
    "AUTH_SERVICE",
    "AWS_ACCESS_KEY_ID",
    "AWS_SECRET_ACCESS_KEY",
    "AWS_ENDPOINT_URL",
    "AWS_REGION",
    "AWS_BUCKET",
  ]; // "CLOUD_NAME", "CLOUD_KEY", "CLOUD_SECRET",
  const optional = ["USE_TLS"];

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

async function ensureCertificates() {
  const certpath = "/tls/tls.crt";
  const keypath = "/tls/tls.key";

  console.log(`USE_TLS set to true, ensuring certificate (${certpath}) and private key (${keypath}) are present...`);

  for (const file of [certpath, keypath]) {
    await new Promise((resolve, reject) => {
      access(file, constants.R_OK, err => {
        if (!err) return resolve(file);
        console.error(err);
        console.error(`error accessing ${file}.. `);
        process.exit(1);
      });
    });
  }
}

// function initCloudinary() {
//   cloudinary.config({
//     cloud_name: process.env.CLOUD_NAME!,
//     api_key: process.env.CLOUD_KEY!,
//     api_secret: process.env.CLOUD_SECRET!,
//   });
// }
