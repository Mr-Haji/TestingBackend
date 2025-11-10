import { IFees } from "@defs/fees";
import { reqUser } from "@defs/request";
import Fees from "@models/Fees";
import { IStreamEvent } from "@defs/streams";

export const watchFees = (io: any) => {
  const stream = Fees.watch(undefined, { fullDocument: "updateLookup" });
  console.log("[stream] watching 'fees' collection...");

  stream.on("error", err => {
    console.log("!! watchFees Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchFees Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchFees Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<IFees>): returnOutput {
  const output: returnOutput = [];

  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: ["admins:all"],
        event: `fees-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`fees:${data.documentKey._id}`],
        event: `fees-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      output.push({
        rooms: [`fees:${data.documentKey._id}`],
        event: `fees-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`fees:${data.documentKey._id}`],
        event: `fees-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// export const watchFees = (io: any) => {
//   const stream = Fees.watch(undefined, { fullDocument: "updateLookup" });
//   console.log("[stream] watching 'fees' collection...");

//   stream.on("change", async (data: any) => {
//     if (["drop", "dropDatabase", "rename", "invalidate"].includes(data.operationType)) return;
//     const event = "fees-" + data.operationType;
//     if (!data.fullDocument) {
//       console.log(`data.fullDocument is not. OperationType: ${event}`);
//     }
//     const rooms = getFeesRooms(data.operationType, data.fullDocument);
//     const body = getBody(data);

//     io.to(rooms).emit(event, body);
//   });
// };

// function getBody(data: any) {
//   const body: any = { operationType: data.operationType };
//   switch (data.operationType) {
//     case "insert":
//       body["fullDocument"] = data.fullDocument;
//       break;
//     case "delete":
//       body["_id"] = data.documentKey._id;
//       break;
//     case "update":
//       body["_id"] = data.documentKey._id;
//       body["updateDescription"] = data.updateDescription;
//       break;
//     case "replace":
//       body["_id"] = data.documentKey._id;
//       body["fullDocument"] = data.fullDocument;
//       break;
//     default:
//       console.log(`wtf is operation: ${data.operationType}`);
//       return {};
//   }
//   return body;
// }

export const isRelatedFees = async (_id: string, user: reqUser) => {
  if (user.role === "admin") return true;

  if (user.role === "client") {
    return await Fees.exists({ _id, active: true });
  }
  return false;
};

// function getFeesRooms(operationType: string, fees: IFees) {
//   if (!fees) return [];
//   const rooms = [`fees:${fees._id}`];

//   if (operationType === "insert") {
//     rooms.push(`admins`);
//   }
// }
