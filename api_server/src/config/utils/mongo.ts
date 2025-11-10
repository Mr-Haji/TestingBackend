import { handler } from "@defs/request";
import { connect, startSession, connection, set } from "mongoose";

export const connectMongoDB = async () => {
  try {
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
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

export const connectDatabase = async () => {
  await connectMongoDB();
  await createCollections();
  // set("debug", true);
};

async function createCollections() {
  /*
    Transactions cannot create collection at the same time as insert. So collection must be created in advance
    */
  for (const colName of [
    "users",
    "containers",
    "cycles",
    "cities",
    "fees",
    "items",
    "orders",
    "pickups",
    "products",
    "purges",
    "transfers",
  ]) {
    try {
      await connection.createCollection(colName);
    } catch {}
  }
}

export const usesTransaction: handler = async (req, res, next) => {
  req.session = await startSession();
  req.session.startTransaction();
  return next();
};
