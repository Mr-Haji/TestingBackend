import { IItem } from "@defs/item";
import { reqUser } from "@defs/request";
import Item from "@models/Item";
import { IStreamEvent } from "@defs/streams";

export const watchItems = (io: any) => {
  const stream = Item.watch(undefined, { fullDocument: "updateLookup" });
  console.log("[stream] watching 'items' collection...");

  stream.on("error", err => {
    console.log("!! watchItems Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchItems Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchItems Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<IItem>): returnOutput {
  const output: returnOutput = [];

  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      let props = [`items:${data.fullDocument.client._id}`];
      if (data.fullDocument.warehouse) props.push(`items:${data.fullDocument.warehouse._id}`);
      output.push({
        rooms: props,
        event: `items-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`items:${data.documentKey._id}`],
        event: `items-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      output.push({
        rooms: [`items:${data.documentKey._id}`],
        event: `items-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`items:${data.documentKey._id}`],
        event: `items-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// export const watchItems = (io: any) => {
//   const stream = Item.watch(undefined, { fullDocument: "updateLookup" });
//   console.log("[stream] watching 'items' collection...");

//   stream.on("change", async (data: any) => {
//     if (["drop", "dropDatabase", "rename", "invalidate"].includes(data.operationType)) return;
//     const event = "items-" + data.operationType;
//     if (!data.fullDocument) {
//       console.log(`data.fullDocument is not. OperationType: ${event}`);
//     }
//     const rooms = getItemRooms(data.operationType, data.fullDocument);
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
//       console.log(data.updateDescription);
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

export const isRelatedItem = async (_id: string, user: reqUser) => {
  if (user.role === "admin") return true;
  if (user.role === "followup") return true;

  if (user.role === "client") {
    return await Item.exists({ _id, "client._id": user.client._id });
  }

  if (user.role === "warehouse") {
    return await Item.exists({ _id, "warehouse._id": user.warehouse._id });
  }

  if (user.role === "deliverer") {
    return await Item.exists({ _id, "deliverer._id": user._id });
  }

  return false;
};

// function getItemRooms(operationType: string, item: IItem) {
//   if (!item) return [];
//   const rooms = [`items:${item._id}`];

//   return rooms;
// }
