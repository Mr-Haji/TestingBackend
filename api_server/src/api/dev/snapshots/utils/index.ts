import { SNAPSHOT_DIR } from "@config/linked/constants";
import City from "@models/City";
import Container from "@models/Container";
import Cycle from "@models/Cycle";
import Fees from "@models/Fees";
import Item from "@models/Item";
import Order from "@models/Order";
import Pickup from "@models/Pickup";
import Product from "@models/Product";
import Purge from "@models/Purge";
import Transfer from "@models/Transfer";
import User from "@models/User";
import AdminPayment from "@models/AdminPayment";
import Incident from "@models/Incident";
import { exec } from "child_process";
import fs from "fs";
import ClientError from "@linked/errors/ClientError";
import Snapshot from "@models/Snapshot";

export const generateSnapshot = (name?: string, file?: any, fromProduction?: boolean) => {
  name ||= Date.now() + "";

  if (!name?.includes(".")) {
    name += ".db";
  }

  if (file) {
    return new Promise((resolve, reject) => {
      fs.writeFile(`${SNAPSHOT_DIR}/${name!}`, file.buffer, err => {
        if (err) return reject(err);
        console.log("snapshot created from file");
        resolve(name);
      });
    });
  }
  let db_uri = process.env.MONGO_URI!;

  return new Promise((resolve, reject) => {
    exec(
      `mongodump --forceTableScan --uri="${db_uri}" --archive=${SNAPSHOT_DIR}/${name!} --excludeCollection=snapshots`,
      (err, stderr, stdout) => {
        if (err) {
          console.log("failed to create snapshot");
          return reject(err);
        }
        if (stderr) {
          // for some reason stdout and stderr are flipped
          return reject(stderr);
        }

        console.log("snapshot generated: " + stdout);
        resolve(name);
      }
    );
  });
};

export const clearDatabase = async () => {
  console.log("\nClearing data...");
  await User.deleteMany({});
  await City.deleteMany({});
  await Fees.deleteMany({});
  await Product.deleteMany({});
  await Item.deleteMany({});
  await Pickup.deleteMany({});
  await Transfer.deleteMany({});
  await Cycle.deleteMany({});
  await Purge.deleteMany({});
  await Fees.deleteMany({});
  await Order.deleteMany({});
  await Container.deleteMany({});
  await AdminPayment.deleteMany({});
  await Incident.deleteMany({});
  console.log("Done Clearing data...");
};

export const ensureFileExists = async (filename: string) => {
  const exists = fs.existsSync(`${SNAPSHOT_DIR}/${filename}`);
  if (exists) return;
  throw new ClientError(`file ${filename} not found`, `fichier ${filename} introuvable`);
};

export const restoreFile = (filename: string) => {
  console.log("restoring snapshot...");
  return new Promise((resolve, reject) => {
    exec(`mongorestore --uri="${process.env.MONGO_URI!}" --archive=${SNAPSHOT_DIR}/${filename!}`, (err, stderr, stdout) => {
      if (err) {
        console.log("failed to restore snapshot");
        return reject(err);
      }

      if (stderr) return reject(new Error(stderr));

      console.log("snapshot restored " + stdout);
      resolve(filename);
    });
  });
};

export const deleteFile = (filename: string) => {
  return new Promise((resolve, reject) => {
    exec(`rm ${SNAPSHOT_DIR}/${filename}`, (err, stdout, stderr) => {
      if (err && !`${err}`.includes("No such file or directory")) return reject(err);
      console.log(`snapshot deleted, ${stdout}`);
      resolve(filename);
    });
  });
};

export const getIteration = () => {
  if (process.env.APP_ENV !== "staging") return "";
  const bind_port = process.env.BIND_PORT;
  if (!bind_port) return "";
  return bind_port.slice(3);
};

export const resetToBase = (filename: string) => {
  return new Promise((resolve, reject) => {
    exec(
      `mongorestore --uri="${process.env
        .MONGO_URI!}" --nsFrom 'livo.*' --nsTo 'livo${getIteration()}.*' --archive=${SNAPSHOT_DIR}/${filename!} `,
      (err, stderr, stdout) => {
        if (err) {
          console.log("failed to restore snapshot");
          return reject(err);
        }

        if (stderr) return reject(new Error(stderr));

        console.log("snapshot restored " + stdout);
        resolve(filename);
      }
    );
  });
};

export const disableCurrentDefault = async (except_id?: string) => {
  await Snapshot.updateOne({ isDefault: true, _id: { $ne: except_id } }, { $set: { isDefault: false } });
};
