import { IUser } from "@defs/user";
import { reqUser } from "@defs/request";
import User from "@models/User";
import { IStreamEvent } from "@defs/streams";

export const watchClients = (io: any) => {
  const stream = User.watch([{ $match: { "fullDocument.role": "client", "fullDocument.isMainUser": true } }], {
    fullDocument: "updateLookup",
  });
  console.log("[stream] watching 'client users' collection...");

  stream.on("error", err => {
    console.log("!! watchClients Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchClients Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchClients Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<IUser & { role: "client" }>): returnOutput {
  const output: returnOutput = [];

  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [`commercials:all`],
        event: `clients-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`clients:${data.documentKey._id}`],
        event: `clients-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      if (data.updateDescription.updatedFields?.deleted) {
        return [
          {
            rooms: [`clients:${data.documentKey._id}`],
            event: `clients-delete`,
            body: { _id: data.documentKey._id },
          },
        ];
      }
      output.push({
        rooms: [`clients:${data.documentKey._id}`],
        event: `clients-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`clients:${data.documentKey._id}`],
        event: `clients-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// export const watchClients = (io: any) => {
//   const stream = User.watch([{ $match: { "fullDocument.role": "client", "fullDocument.isMainUser": true } }], {
//     fullDocument: "updateLookup",
//   });
//   console.log("[stream] watching 'clients' collection...");

//   stream.on("change", async (data: any) => {
//     if (["drop", "dropDatabase", "rename", "invalidate"].includes(data.operationType)) return;
//     const event = "clients-" + data.operationType;
//     if (!data.fullDocument) {
//       console.log(`data.fullDocument is not. OperationType: ${event}`);
//     }
//     const rooms = getClientRooms(data.operationType, data.fullDocument);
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

// function getClientRooms(operationType: string, user: IUser & { role: "client" }) {
//   if (!user) return [];
//   const rooms = [`clients:${user._id}`];

//   if (operationType === "insert") {
//     rooms.push("commercials");
//   }

//   return rooms;
// }
