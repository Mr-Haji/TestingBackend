import { IUser } from "@defs/user";
import { reqUser } from "@defs/request";
import User from "@models/User";
import { IStreamEvent } from "@defs/streams";

export const watchWarehouses = (io: any) => {
  const stream = User.watch([{ $match: { "fullDocument.role": "warehouse", "fullDocument.isMainUser": true } }], {
    fullDocument: "updateLookup",
  });
  console.log("[stream] watching 'warehouse users' collection...");

  stream.on("error", err => {
    console.log("!! watchWarehouses Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchWarehouses Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchWarehouses Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<IUser & { role: "warehouse" }>): returnOutput {
  const output: returnOutput = [];
  // const { operationType, fullDocument, documentKey, updateDescription } = data;
  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [`admins:all`],
        event: `warehouses-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`warehouses:${data.documentKey._id}`],
        event: `warehouses-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      if (data.updateDescription.updatedFields?.deleted) {
        return [
          {
            rooms: [`warehouses:${data.documentKey._id}`],
            event: `warehouses-delete`,
            body: { _id: data.documentKey._id },
          },
        ];
      }
      output.push({
        rooms: [`warehouses:${data.documentKey._id}`],
        event: `warehouses-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`warehouses:${data.documentKey._id}`],
        event: `warehouses-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// export const watchWarehouses = (io: any) => {
//   const stream = User.watch([{ $match: { "fullDocument.role": "warehouse", "fullDocument.isMainUser": true } }], {
//     fullDocument: "updateLookup",
//   });
//   console.log("[stream] watching 'warehouse' collection...");

//   stream.on("change", async (data: any) => {
//     if (["drop", "dropDatabase", "rename", "invalidate"].includes(data.operationType)) return;
//     const event = "warehouses-" + data.operationType;
//     if (!data.fullDocument) {
//       console.log(`data.fullDocument is not. OperationType: ${event}`);
//     }
//     const rooms = getWarehouseRooms(data.operationType, data.fullDocument);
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

// function getWarehouseRooms(operationType: string, user: IUser & { role: "warehouse" }) {
//   if (!user) return [];
//   const rooms = [`warehouses:${user._id}`];

//   if (operationType === "insert") {
//     rooms.push("admins");
//   }

//   return rooms;
// }
