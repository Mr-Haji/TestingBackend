import { ICycle } from "@defs/cycle";
import Cycle from "@models/Cycle";
import { IStreamEvent } from "@defs/streams";
import { reqUser } from "@defs/request";

export const watchCycles = (io: any) => {
  const stream = Cycle.watch(undefined, { fullDocument: "updateLookup" });
  console.log("[stream] watching 'cycle' collection...");

  stream.on("error", err => {
    console.log("!! watchCycles Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchCycles Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchCycles Stream Close");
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

  const owner = (() => {
    switch (data.fullDocument?.to.account) {
      case "warehouse":
        return `cycles:${data.fullDocument.from.deliverer._id}`;
      case "admin":
        return `cycles:${data.fullDocument.from.warehouse._id}`;
      case "client":
        return `cycles:${data.fullDocument.to.client._id}`;
      case "tenant":
        return `cycles:${data.fullDocument.to.tenant._id}`;
      default:
        return ``;
    }
  })();
  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [owner],
        event: `cycles-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`cycles:${data.documentKey._id}`],
        event: `cycles-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      output.push({
        rooms: [`cycles:${data.documentKey._id}`],
        event: `cycles-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`cycles:${data.documentKey._id}`],
        event: `cycles-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// export const watchCycles = (io: any) => {
//   const stream = Cycle.watch(undefined, { fullDocument: "updateLookup" });
//   console.log("[stream] watching 'cycles' collection...");

//   stream.on("change", async (data: any) => {
//     if (["drop", "dropDatabase", "rename", "invalidate"].includes(data.operationType)) return;
//     const event = "cycles-" + data.operationType; // custom name such as clientCyles or invoices
//     if (!data.fullDocument) {
//       console.log(`data.fullDocument is not. OperationType: ${event}`);
//     }
//     const rooms = getCycleRooms(data.operationType, data.fullDocument);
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

export const isRelatedCycle = async (_id: string, user: reqUser) => {
  if (user.role === "admin") return true;
  if (user.role === "payman") return true;

  if (user.role === "client") {
    return await Cycle.exists({ _id, "to.client._id": user.client._id });
  }

  if (user.role === "warehouse") {
    return await Cycle.exists({
      _id,
      $or: [{ "from.warehouse._id": user.warehouse._id }, { "to.warehouse._id": user.warehouse._id }],
    });
  }

  if (user.role === "deliverer") {
    return await Cycle.exists({ _id, "from.deliverer._id": user._id });
  }

  return false;
};

// function getCycleRooms(operationType: string, cycle: ICycle) {
//   if (!cycle) return [];
//   const rooms = [`cycles:${cycle._id}`];

//   if (operationType === "insert") {
//     if (cycle.from.account === "deliverer") {
//       rooms.push(`users:${cycle.from.deliverer._id}`); // `warehouses:${cycle.to.warehouse._id}`,
//     }
//     if (cycle.from.account === "warehouse") {
//       rooms.push(`warehouses:${cycle.from.warehouse._id}`, `warehouseCycles`);
//     }
//     if (cycle.from.account === "admin") {
//       // @ts-ignore ??
//       rooms.push(`clients:${cycle.to.client._id}`, `clientCycles`);
//     }
//   }

//   return rooms;
// }
