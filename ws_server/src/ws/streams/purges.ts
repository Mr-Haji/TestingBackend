import Purge from "@models/Purge";
import { reqUser } from "@defs/request";
import { IPurge } from "@defs/purge";
import { IStreamEvent } from "@defs/streams";

export const watchPurges = (io: any) => {
  const stream = Purge.watch(undefined, { fullDocument: "updateLookup" });
  console.log("[stream] watching 'purges' collection...");

  stream.on("error", err => {
    console.log("!! watchPurges Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchPurges Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchPurges Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<IPurge>): returnOutput {
  const output: returnOutput = [];

  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [`warehouses:${data.fullDocument.warehouse._id}`, `purges:${data.fullDocument.client._id}`],
        event: `purges-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`purges:${data.documentKey._id}`],
        event: `purges-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      output.push({
        rooms: [`purges:${data.documentKey._id}`],
        event: `purges-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`purges:${data.documentKey._id}`],
        event: `purges-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}
// export const watchPurges = (io: any) => {
//   const stream = Purge.watch(undefined, { data.fullDocument: "updateLookup" });
//   console.log("[stream] watching 'purges' collection...");

//   stream.on("change", async (data: any) => {
//     if (["drop", "dropDatabase", "rename", "invalidate"].includes(data.operationType)) return;
//     const event = "purges-" + data.operationType;
//     if (!data.fullDocument) {
//       console.log(`data.fullDocument is not. OperationType: ${event}`);
//     }
//     const rooms = getPurgeRooms(data.operationType, data.fullDocument);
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

export const isRelatedPurge = async (_id: string, user: reqUser) => {
  if (user.role === "admin") return true;
  if (user.role === "followup") return true;

  if (user.role === "client") {
    return await Purge.exists({ _id, "client._id": user.client._id });
  }

  if (user.role === "warehouse") {
    return await Purge.exists({ _id, "warehouse._id": user.warehouse._id });
  }
  return false;
};

// function getPurgeRooms(operationType: string, purge?: IPurge) {
//   if (!purge) return [];
//   const rooms = [`purges:${purge._id}`];

//   if (operationType === "insert") {
//     rooms.push(`warehouses:${purge.warehouse._id}`);
//   }

//   return purge;
// }
