import dotenv from "dotenv";
import { join } from "path";
import { writeFile } from "fs/promises";
import { closeMongoConnections, openMongoConnections } from "./mongo";
import { exec } from "child_process";
import { Mount_Path } from "./misc";

export async function startupTasks() {
  if (process.env.NODE_ENV === "development") {
    dotenv.config({
      path: join(__dirname, "..", "..", "..", ".env"),
    });
  }
  ensureEnvironment();
  await ensureBinariesAvailable();
  await ensureVolumeMount();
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

async function ensureVolumeMount() {
  try {
    await writeFile(join(Mount_Path, "test.txt"), "test content", { encoding: "utf-8" });
    console.log("Mount path verification success..");
  } catch (err) {
    console.log(err, `Failed to write in expected mount path (${Mount_Path})`);
    process.exit(1);
  }
}

function ensureBinariesAvailable() {
  return new Promise((resolve, reject) => {
    const binaries = ["mongodump", "mongorestore"];

    for (const binary of binaries) {
      exec(`${binary} --help`, (error, _stdout, stderr) => {
        if (!error && !stderr) return;
        console.log(error, stderr, `binary ${binary} could not be executed`);
        process.exit(1);
      });
    }
    console.log("Binaries verification success...");
    resolve(true);
  });
}

export async function closingTasks() {
  await closeMongoConnections();
}
