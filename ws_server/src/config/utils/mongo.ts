import { handler } from "@defs/request";
import { connect, startSession } from "mongoose";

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
};

export const connectDatabase = async () => {
  await connectMongoDB();
  // set("debug", true);
};

// export const usesTransaction: handler = async (req, res, next) => {
//   req.session = await startSession();
//   req.session.startTransaction();
//   return next();
// };
