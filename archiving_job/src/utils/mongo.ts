import { MongoClient } from "mongodb";
import { collectionFilters, getDestCollection } from "./collections";

export let srcMongoDB: MongoClient | undefined;
export let destMongoDB: MongoClient | undefined;

const connectMongoDB1 = async () => {
  const uri = process.env.SRC_MONGO_URI;
  if (!uri) {
    throw new Error("SRC_MONGO_URI environment variable not found.");
  }
  srcMongoDB = new MongoClient(uri);
  await srcMongoDB.connect();

  console.log("Source MongoDb database connected...");
};

const connectMongoDB2 = async () => {
  const uri = process.env.DEST_MONGO_URI;
  if (!uri) {
    throw new Error("DEST_MONGO_URI environment variable not found.");
  }
  destMongoDB = new MongoClient(uri);
  await destMongoDB.connect();

  console.log("Destination MongoDb database connected...");

  // await createAppropriateCollections();
};

export const openMongoConnections = async () => {
  await connectMongoDB1();
  await connectMongoDB2();
};

export const closeMongoConnections = async () => {
  await srcMongoDB!.close();
  await destMongoDB!.close();
};

async function createAppropriateCollections() {
  for (const col of Object.keys(collectionFilters)) {
    try {
      await destMongoDB!.db().createCollection(getDestCollection(col), {});
    } catch (err) {
      console.log((err as Error).message, "\n", "Failed to create collection %s", col);
    }
  }
}
