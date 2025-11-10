import { connect } from "mongoose";
import { MongoClient } from "mongodb";

export const connectMongoDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI environment variable not found.");
  }
  await connect(uri, {
    useCreateIndex: true,
    useNewUrlParser: true,
    useUnifiedTopology: true,
    useFindAndModify: false,
  });
  console.log("MongoDb database connected...");
  if (!process.env.ARCHIVE_MONGO_URI) return;
  await testArchiveDatabase();
};

export const connectDatabase = async () => {
  await connectMongoDB();
  // set("debug", true);
};

async function testArchiveDatabase() {
  const uri = process.env.ARCHIVE_MONGO_URI!;
  const tempClient = new MongoClient(uri);
  await tempClient.connect();
  if (tempClient.isConnected()) return await tempClient.close();
  throw new Error(`cannot connect to archive mongo @ '${uri}'.`);
}
