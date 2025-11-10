import Pickup from "@models/Pickup";
import { reqUser } from "@defs/request";
import { FilterQuery } from "mongoose";
import { IPickup } from "@defs/pickup";
import { IStreamEvent } from "@defs/streams";

export const watchPickups = (io: any) => {
  const stream = Pickup.watch(undefined, { fullDocument: "updateLookup" });
  console.log("[stream] watching 'pickups' collection...");

  stream.on("error", err => {
    console.log("!! watchPickups Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchPickups Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchPickups Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<IPickup>): returnOutput {
  const output: returnOutput = [];

  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [
          `pickups:${data.fullDocument.warehouse?._id || data.fullDocument.target?.city}`,
          `pickups:${data.fullDocument.client._id}`,
          `followups:all`,
        ],
        event: `pickups-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`pickups:${data.documentKey._id}`],
        event: `pickups-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      if (data.updateDescription.updatedFields?.deleted) {
        return [
          {
            rooms: [`pickups:${data.documentKey._id}`],
            event: `pickups-delete`,
            body: { _id: data.documentKey._id },
          },
        ];
      }
      // if change city update
      if (data.updateDescription.updatedFields?.target?.city) {
        // send delete to old city (how to get old city?)
        output.push({
          rooms: [`pickups:${data.fullDocument?.target?.city}`], // duplicate if same warehouse/
          event: `pickups-insert`,
          body: { fullDocument: data.fullDocument },
        });
      }

      // if deliverer change
      if (data.updateDescription.updatedFields?.deliverer) {
        // send delete to old deliverer (how to get old deliverer?)
        output.push({
          rooms: [`pickups:${data.fullDocument?.deliverer?._id}`],
          event: `pickups-insert`,
          body: { fullDocument: data.fullDocument },
        });
      }

      output.push({
        rooms: [`pickups:${data.documentKey._id}`],
        event: `pickups-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`pickups:${data.documentKey._id}`],
        event: `pickups-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// export const watchPickups = (io: any) => {
//   const stream = Pickup.watch(undefined, { fullDocument: "updateLookup" });
//   console.log("[stream] watching 'pickups' collection...");

//   stream.on("change", async (data: any) => {
//     if (["drop", "dropDatabase", "rename", "invalidate"].includes(data.operationType)) return;
//     const event = "pickups-" + data.operationType;
//     if (!data.fullDocument) {
//       console.log(`data.fullDocument is not. OperationType: ${event}`);
//     }
//     const rooms = getPickupRooms(data.operationType, data.fullDocument);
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

export const isRelatedPickup = async (_id: string, user: reqUser) => {
  if (user.role === "admin") return;
  if (user.role === "followup") return true;

  if (user.role === "client") {
    return await Pickup.exists({ _id, "client._id": user.client._id });
  }

  if (user.role === "warehouse") {
    if (user.warehouse.main) return true;
    if (!user.warehouse.options.pickups) return false;
    return await Pickup.exists({
      _id,
      $or: [
        { "warehouse._id": user.warehouse._id },
        { warehouse: { $exists: false }, "target.city": { $in: user.warehouse.working_cities } },
      ],
    });
  }

  if (user.role === "deliverer") {
    if (!user.deliverer.options.pickups) return false;

    return await Pickup.exists({
      _id,
      type: "paid",
      "deliverer._id": user._id,
    });
  }
  return false;
};

// function getPickupRooms(operationType: string, pickup: IPickup) {
//   if (!pickup) return [];
//   const rooms = [`pickups:${pickup._id}`];

//   if (["replace", "insert"].includes(operationType)) {
//     rooms.push(
//       `clients:${pickup.client._id}`,
//       `warehouses:${pickup.warehouse?._id}`,
//       `warehouses:${pickup.target?.city}`,
//       `followups`
//     );
//   }

//   return rooms;
// }

/*

send full document on update
on clientside check if user should keep? if not ignore,
if so add)
? 
*/
