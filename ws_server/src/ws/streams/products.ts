import Product from "@models/Product";
import { reqUser } from "@defs/request";
import { IProduct } from "@defs/product";
import { IStreamEvent } from "@defs/streams";

export const watchProducts = (io: any) => {
  const stream = Product.watch(undefined, { fullDocument: "updateLookup" });
  console.log("[stream] watching 'products' collection...");

  stream.on("error", err => {
    console.log("!! watchProducts Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchProducts Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchProducts Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<IProduct>): returnOutput {
  const output: returnOutput = [];

  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [`products:${data.fullDocument.client._id}`],
        event: `products-${data.operationType}`,
        body: { fullDocument: { ...data.fullDocument, items: [] } },
      });
      break;
    case "delete":
      output.push({
        rooms: [`products:${data.documentKey._id}`],
        event: `products-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      output.push({
        rooms: [`products:${data.documentKey._id}`],
        event: `products-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`products:${data.documentKey._id}`],
        event: `products-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: { ...data.fullDocument, items: [] } },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// export const watchProducts = (io: any) => {
//   const stream = Product.watch(undefined, { fullDocument: "updateLookup" });
//   console.log("[stream] watching 'products' collection...");

//   stream.on("change", async (data: any) => {
//     if (["drop", "dropDatabase", "rename", "invalidate"].includes(data.operationType)) return;
//     const event = "products-" + data.operationType;
//     if (!data.fullDocument) {
//       console.log(`data.fullDocument is not. OperationType: ${event}`);
//     }
//     const rooms = getProductRooms(data.operationType, data.fullDocument);
//     const body = getBody(data);

//     io.to(rooms).emit(event, body);
//   });
// };

// function getBody(data: any) {
//   const body: any = { operationType: data.operationType };
//   switch (data.operationType) {
//     case "insert":
//       body["fullDocument"] = formatDoc(data.fullDocument);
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

export const isRelatedProduct = async (_id: string, user: reqUser) => {
  if (user.role === "admin") return true;
  if (user.role === "followup") return true;

  if (user.role === "client") {
    return await Product.exists({ _id, "client._id": user.client._id });
  }
  return false;
};

// function getProductRooms(operationType: string, product: IProduct) {
//   if (!product) return [];
//   const rooms = [`products:${product._id}`];

//   if (operationType === "insert") {
//     rooms.push(`clients:${product.client._id}`); // bug frontend
//   }

//   return rooms;
// }

function formatDoc(doc: IProduct) {
  return { ...doc, items: [] };
}
