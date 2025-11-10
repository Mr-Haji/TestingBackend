import User from "@models/User";
import { reqUser } from "@defs/request";
import { IUser } from "@defs/user";
import { IStreamEvent } from "@defs/streams";

export const watchUsers = (io: any) => {
  const stream = User.watch(undefined, { fullDocument: "updateLookup" });
  console.log("[stream] watching 'users' collection...");

  stream.on("error", err => {
    console.log("!! watchUsers Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchUsers Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchUsers Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<IUser>): returnOutput {
  const output: returnOutput = [];

  const inCharge = (() => {
    switch (data.fullDocument?.role) {
      case "client":
        return "commercials:all";
      case "deliverer":
        return `warehouses:${data.fullDocument.deliverer.warehouse._id}`;
      default:
        return `admins:all`;
    }
  })();

  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [inCharge],
        event: `warehouses-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`users:${data.documentKey._id}`],
        event: `users-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      if (data.updateDescription.updatedFields?.deleted) {
        return [
          {
            rooms: [`users:${data.documentKey._id}`],
            event: `users-delete`,
            body: { _id: data.documentKey._id },
          },
        ];
      }
      output.push({
        rooms: [`users:${data.documentKey._id}`],
        event: `users-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`users:${data.documentKey._id}`],
        event: `users-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// export const watchUsers = (io: any) => {
// const stream = User.watch(undefined, { fullDocument: "updateLookup" });
// console.log("[stream] watching 'users' collection...");

//   stream.on("change", async (data: any) => {
//     if (["drop", "dropDatabase", "rename", "invalidate"].includes(data.operationType)) return;
//     const event = "users-" + data.operationType; // custom name such as warehouses / clients etc for clientisde model
//     if (!data.fullDocument) {
//       console.log(`data.fullDocument is not. OperationType: ${event}`);
//     }
//     const rooms = getUserRooms(data.operationType, data.fullDocument);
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

// export const isRelatedUser = async (_id: string, user: reqUser) => {
//   if (user._id === _id) return true;
//   if (user.role === "admin") return true;

//   if (user.role === "followup") {
//     return await User.exists({ _id, role: "client" });
//   }

//   if (user.role === "warehouse") {
//     return await User.exists({ _id, "deliverer.warehouse._id": user.warehouse._id });
//   }

//   return false;
// };

// function getUserRooms(operationType: string, user: IUser) {
//   const rooms: string[] = [];

//   if (!user) return rooms;

//   if (user.role === "deliverer") rooms.push(`deliverers:${user._id}`);
//   if (user.role === "warehouse") rooms.push(`warehouses:${user.warehouse._id}`); // format broken
//   if (user.role === "client") rooms.push(`clients:${user.client._id}`); // format broken

//   return rooms;
// }
