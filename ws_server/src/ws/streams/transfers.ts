import Transfer from "@models/Transfer";
import { reqUser } from "@defs/request";
import { ITransfer } from "@defs/transfer";
import { IStreamEvent } from "@defs/streams";

export const watchTransfers = (io: any) => {
  const stream = Transfer.watch(undefined, { fullDocument: "updateLookup" });
  console.log("[stream] watching 'transfers' collection...");

  stream.on("error", err => {
    console.log("!! watchTransfers Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchTransfers Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchTransfers Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<ITransfer>): returnOutput {
  const output: returnOutput = [];
  // const { operationType, fullDocument, documentKey, updateDescription } = data;
  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [`transfers:${data.fullDocument.client._id}`, `transfers:${data.fullDocument.from_city}`, `followups:all`],
        event: `transfers-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`transfers:${data.documentKey._id}`],
        event: `transfers-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      if (data.updateDescription.updatedFields?.deleted) {
        return [
          {
            rooms: [`transfers:${data.documentKey._id}`],
            event: `transfers-delete`,
            body: { _id: data.documentKey._id },
          },
        ];
      }
      output.push({
        rooms: [`transfers:${data.documentKey._id}`],
        event: `transfers-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`transfers:${data.documentKey._id}`],
        event: `transfers-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

export const isRelatedTransfer = async (_id: string, user: reqUser) => {
  if (user.role === "admin") return true;
  if (user.role === "followup") return true;

  if (user.role === "client") {
    return await Transfer.exists({ _id, "client._id": user.client._id });
  }

  if (user.role === "warehouse") {
    return await Transfer.exists({ _id, from_city: { $in: user.warehouse.working_cities } });
  }
  return false;
};
