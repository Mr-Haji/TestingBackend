import { ObjectId } from "mongodb";
import { getDaysAgoDate, Mount_Path } from "./misc";
import { destMongoDB, srcMongoDB } from "./mongo";
import { exec } from "child_process";
import { join } from "path";

async function execute(command: string) {
  return new Promise<string>((resolve, reject) => {
    exec(command, (error, stdout, stderr) => {
      if (error) return reject(error);
      if (stderr) return reject(stderr);
      return resolve(stdout);
    });
  });
}

// mongodump hangs  ??
// async function copyOrders(days_interval: number) {
//   const fileName = join(Mount_Path, "orders.dump");
//   const dumpCommand = [
//     "mongodump",
//     `--uri="${process.env.SRC_MONGO_URI}"`,
//     `--collection=orders`,
//     `--query='${JSON.stringify({ "timestamps.created": { $gte: getDaysAgoDate(days_interval) } })}'`,
//     `--archive=${fileName}`,
//     `--verbose`,
//   ].join(" ");

//   const restoreCommand = [
//     "mongorestore",
//     `--uri="${process.env.SRC_MONGO_URI}"`,
//     `--collection=orders`,
//     `--archive=${fileName}`,
//   ].join(" ");

//   try {
//     const _stdout = await execute(dumpCommand);
//     console.log(_stdout);
//   } catch (err) {
//     console.log(err, `Failed to mongodump orders using command: '${dumpCommand.replace(/(--uri=")[^"]+(")/, "$1***$2")}'`);
//     process.exit(1);
//   }

//   try {
//     const _stdout = await execute(restoreCommand);
//     console.log(_stdout);
//   } catch (err) {
//     console.log(err, `Failed to mongorestore orders using command: '${restoreCommand.replace(/(--uri=")[^"]+(")/, "$1***$2")}'`);
//     process.exit(1);
//   }

//   console.log("Done with orders...");
// }

async function copyOrders(days_interval: number) {
  try {
    const documents = await srcMongoDB!
      .db()
      .collection("orders")
      .find({ "timestamps.created": { $gte: getDaysAgoDate(days_interval) } })
      .toArray();

    console.log(`Found ${documents.length} order(s) to transfer...`);

    if (documents.length < 1) return;

    const saveResult = await destMongoDB!.db().collection("neworders").insertMany(documents);
    console.log(`Saved ${saveResult.insertedCount} order(s)...`);

    await destMongoDB!
      .db()
      .collection("neworders")
      .aggregate([{ $merge: { into: "orders", on: "_id", whenMatched: "replace", whenNotMatched: "insert" } }])
      .toArray();

    console.log(`Transfered x order(s)...`);

    const cleanedResult = await destMongoDB!.db().collection("neworders").deleteMany({});
    console.log(`Cleaned ${cleanedResult.deletedCount} order(s)...\n`);
  } catch (err) {
    console.log(err);
  }
}

async function copyTickets(days_interval: number) {
  try {
    const documents = await srcMongoDB!
      .db()
      .collection("tickets")
      .find({ "timestamps.created": { $gte: getDaysAgoDate(days_interval) } })
      .toArray();

    console.log(`Found ${documents.length} ticket(s) to transfer...`);

    if (documents.length < 1) return;

    const saveResult = await destMongoDB!.db().collection("newtickets").insertMany(documents);
    console.log(`Saved ${saveResult.insertedCount} ticket(s)...`);

    await destMongoDB!
      .db()
      .collection("newtickets")
      .aggregate([{ $merge: { into: "tickets", on: "_id", whenMatched: "replace", whenNotMatched: "insert" } }])
      .toArray();

    console.log(`Transfered x ticket(s)...`);

    const cleanedResult = await destMongoDB!.db().collection("newtickets").deleteMany({});
    console.log(`Cleaned ${cleanedResult.deletedCount} ticket(s)...\n`);
  } catch (err) {
    console.log(err);
  }
}

async function copySignups(days_interval: number) {
  try {
    const documents = await srcMongoDB!
      .db()
      .collection("users")
      .find({ role: "client", isMainUser: true, "timestamps.created": { $gte: getDaysAgoDate(days_interval) } })
      .project({ creation_date: "$timestamps.created" })
      .toArray();

    console.log(`Found ${documents.length} user(s) to transfer...`);

    if (documents.length < 1) return;

    const saveResult = await destMongoDB!.db().collection("newusers").insertMany(documents);
    console.log(`Saved ${saveResult.insertedCount} user(s)...`);

    await destMongoDB!
      .db()
      .collection("newusers")
      .aggregate([{ $merge: { into: "users", on: "_id", whenMatched: "replace", whenNotMatched: "insert" } }])
      .toArray();

    console.log(`Transfered x user(s)...`);

    const cleanedResult = await destMongoDB!.db().collection("newusers").deleteMany({});
    console.log(`Cleaned ${cleanedResult.deletedCount} user(s)...\n`);
  } catch (err) {
    console.log(err);
  }
}

// async function copySignups(days_interval: number) {
//   try {
//     const documents = await srcMongoDB!
//       .db()
//       .collection("users")
// .find({ role: "client", isMainUser: true, "timestamps.created": { $gte: getDaysAgoDate(days_interval) } })
// .project({ creation_date: "$timestamps.created" })
//       .toArray();

//     console.log(`Found ${documents.length} client signup(s) to transfer...`);

//     if (documents.length < 1) return;

//     const result = await destMongoDB!
//       .db()
//       .collection("clientsignups")
//       .bulkWrite(
//         documents.map(document => ({ insertOne: { document } })),
//         { ordered: false }
//       );

//     console.log(`Transfered ${result.insertedCount} client signup(s)...\n`);
//   } catch (err) {
//     console.log(err);
//   }
// }

export async function copySrcToDest() {
  const days_interval = process.env.DAYS_INTERVAL ? Number(process.env.DAYS_INTERVAL) : 5;

  if (!process.env.DAYS_INTERVAL) console.log(`DAYS_INTERVAL is not defined...`);
  console.log(`Proceeding with '${days_interval}' as filter days interval...\n`);

  await copyOrders(days_interval);
  await copySignups(days_interval);
  await copyTickets(days_interval);
}
