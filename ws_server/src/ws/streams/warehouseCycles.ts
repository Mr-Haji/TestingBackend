import { ICycle } from "@defs/cycle";
import { reqUser } from "@defs/request";
import Cycle from "@models/Cycle";
import assert from "assert";
import { IStreamEvent } from "@defs/streams";

export const watchWarehouseCycles = (io: any) => {
  const stream = Cycle.watch([{ $match: { "fullDocument.from.account": "warehouse" } }], {
    fullDocument: "updateLookup",
  });
  console.log("[stream] watching 'warehouse cycles' collection...");

  stream.on("error", err => {
    console.log("!! watchWarehouseCycles Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchWarehouseCycles Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchWarehouseCycles Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<ICycle>): returnOutput {
  const output: returnOutput = [];

  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [`paymans:all`],
        event: `warehouseCycles-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`warehouseCycles:${data.documentKey._id}`],
        event: `warehouseCycles-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      output.push({
        rooms: [`warehouseCycles:${data.documentKey._id}`],
        event: `warehouseCycles-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`warehouseCycles:${data.documentKey._id}`],
        event: `warehouseCycles-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// export const watchWarehouseCycles = (io: any) => {
//   const stream = Cycle.watch([{ $match: { "fullDocument.from.account": "warehouse" } }], {
//     fullDocument: "updateLookup",
//   });
//   console.log("[stream] watching 'warehouse cycles' collection...");

//   stream.on("change", async (data: any) => {
//     if (["drop", "dropDatabase", "rename", "invalidate"].includes(data.operationType)) return;
//     const event = "warehouseCycles-" + data.operationType;
//     if (!data.fullDocument) {
//       console.log(`data.fullDocument is not. OperationType: ${event}`);
//     }
//     const rooms = getWarehouseCycleRooms(data.operationType, data.fullDocument);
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

// function getWarehouseCycleRooms(operationType: string, cycle: ICycle) {
//   if (!cycle) return [];
//   const rooms = [`warehouseCycles:${cycle._id}`];
//   assert(cycle.from.account === "warehouse");

//   if (operationType === "insert") {
//     rooms.push("paymans");
//   }

//   return rooms;
// }
