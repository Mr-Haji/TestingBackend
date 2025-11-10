import { IContainer } from "@defs/container";
import { reqUser } from "@defs/request";
import Container from "@models/Container";
import { IStreamEvent } from "@defs/streams";

export const watchContainers = (io: any) => {
  const stream = Container.watch(undefined, { fullDocument: "updateLookup" });
  console.log("[stream] watching 'containers' collection...");

  stream.on("error", err => {
    console.log("!! watchContainers Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchContainers Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchContainers Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<IContainer>): returnOutput {
  const output: returnOutput = [];

  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [`containers:${data.fullDocument.to_warehouse._id}`, `containers:${data.fullDocument.from_warehouse._id}`],
        event: `containers-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`containers:${data.documentKey._id}`],
        event: `containers-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      output.push({
        rooms: [`containers:${data.documentKey._id}`],
        event: `containers-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`containers:${data.documentKey._id}`],
        event: `containers-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// export const watchContainers = (io: any) => {
//   const stream = Container.watch(undefined, { fullDocument: "updateLookup" });
//   console.log("[stream] watching 'containers' collection...");

//   stream.on("change", async (data: any) => {
//     if (["drop", "dropDatabase", "rename", "invalidate"].includes(data.operationType)) return;
//     const event = "containers-" + data.operationType;
//     if (!data.fullDocument) {
//       console.log(`data.fullDocument is not. OperationType: ${event}`);
//     }
//     const rooms = getContainerRooms(data.operationType, data.fullDocument);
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

export const isRelatedContainer = async (_id: string, user: reqUser) => {
  if (user.role === "admin") return true;
  if (user.role === "followup") return true;
  if (user.role === "warehouse") {
    return await Container.exists({
      _id,
      $or: [{ "to_warehouse._id": user.warehouse._id }, { "from_warehouse._id": user.warehouse._id }],
    });
  }
  return false;
};

// function getContainerRooms(operationType: string, container: IContainer) {
//   if (!container) return [];
//   const rooms = [`containers:${container._id}`];

//   if (operationType === "insert") {
//     rooms.push(`warehouses:${container.from_warehouse._id}`, `warehouses:${container.to_warehouse._id}`);
//   }

//   return rooms;
// }
