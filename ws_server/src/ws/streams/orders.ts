import { reqUser } from "@defs/request";
import Order from "@models/Order";
import { FilterQuery } from "mongoose";
import { IOrder } from "@defs/order";
import { IStreamEvent } from "@defs/streams";

export const watchOrders = (io: any) => {
  const stream = Order.watch(undefined, { fullDocument: "updateLookup" });
  console.log("[stream] watching 'orders' collection...");

  stream.on("error", err => {
    console.log("!! watchOrders Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchOrders Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchOrders Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    console.log(JSON.stringify(ioOutput));
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<IOrder>): returnOutput {
  const output: returnOutput = [];

  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [
          `orders:${data.fullDocument.target.city}`,
          `orders:${data.fullDocument.client._id}`,
          `orders:${data.fullDocument.client.user._id}`,
          `followups:all`,
        ],
        event: `orders-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`orders:${data.documentKey._id}`],
        event: `orders-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      if (data.updateDescription.updatedFields?.deleted) {
        return [
          {
            rooms: [`orders:${data.documentKey._id}`],
            event: `orders-delete`,
            body: { _id: data.documentKey._id },
          },
        ];
      }
      // if change city update
      if (data.updateDescription.updatedFields?.target?.city) {
        // send delete to old city (how to get old city?)
        output.push({
          rooms: [`orders:${data.fullDocument?.target?.city}`], // duplicate if same warehouse/
          event: `orders-insert`,
          body: { fullDocument: data.fullDocument },
        });
      }

      // if deliverer change
      if (data.updateDescription.updatedFields?.deliverer) {
        // send delete to old deliverer (how to get old deliverer?)
        output.push({
          rooms: [`orders:${data.fullDocument?.deliverer?._id}`],
          event: `orders-insert`,
          body: { fullDocument: data.fullDocument },
        });
      }
      output.push({
        rooms: [`orders:${data.documentKey._id}`],
        event: `orders-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`orders:${data.documentKey._id}`],
        event: `orders-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// export const watchOrders = (io: any) => {
//   // ignore pinners
//   const stream = Order.watch(undefined, { fullDocument: "updateLookup" });
//   console.log("[stream] watching 'orders' collection...");

//   stream.on("change", async (data: any) => {
//     if (["drop", "dropDatabase", "rename", "invalidate"].includes(data.operationType)) return;
//     const event = "orders-" + data.operationType;
//     if (!data.fullDocument) {
//       console.log(`data.fullDocument is not. OperationType: ${event}`);
//     }
//     const rooms = await getOrderRooms(data.operationType, data.fullDocument);
//     const body = getBody(data);
//     console.log(`event: ${event}; rooms: ${rooms.join(", ")}`);

//     // change to function getIOOutput because custom rules such as operationType being changed to deleted when updatedFields.deleted = true;
//     io.to(rooms).emit(event, body);
//   });
// };

// function getBody(data: any) {
//   const body: any = {};

//   if (data.updateDescription?.updatedFields?.deleted) {
//     data.operationType = "delete";
//   }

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
//   }

//   body["operationType"] = data.operationType;

//   return body;
// }

export const isRelatedOrder = async (_id: string, user: reqUser) => {
  if (user.role === "admin") return true;
  if (user.role === "followup") return true;

  if (user.role === "client") {
    return await Order.exists({ _id, "client._id": user.client._id });
  }

  if (user.role === "warehouse") {
    if (!user.warehouse.options.orders) return false;
    return await Order.exists({ _id, "target.city": { $in: user.warehouse.working_cities } });
  }

  if (user.role === "deliverer") {
    if (!user.deliverer.options.orders) return false;
    return await Order.exists({ _id, "deliverer._id": user._id });
  }

  return false;
};

// async function getOrderRooms(operationType: string, order: IOrder) {
//   if (!order) return [];
//   const rooms = [`orders:${order._id}`];
//   if (operationType === "insert") {
//     rooms.push(`clients:${order.client._id}`, `warehouses:${order.target.city}`, `followups`);
//   }

//   if (["replace", "update"].includes(operationType)) {
//     // if (order.target.zone) {
//     //   rooms.push(`deliverers:orders:${order.target.city}`);
//     // }
//   }

//   console.log(`informing the following rooms:\n${rooms.join(", ")}`);
//   return rooms;
// }
