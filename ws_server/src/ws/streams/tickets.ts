import { IStreamEvent } from "@defs/streams";
import Ticket from "@models/Ticket";
import { ITicket } from "@defs/ticket";

export const watchTickets = (io: any) => {
  const stream = Ticket.watch(undefined, { fullDocument: "updateLookup" });
  console.log("[stream] watching 'tickets' collection...");

  stream.on("error", err => {
    console.log("!! watchTickets Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchTickets Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchTickets Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<ITicket>): returnOutput {
  const output: returnOutput = [];
  // const { operationType, fullDocument, documentKey, updateDescription } = data;
  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [`tickets:${data.fullDocument.client._id}`, `followups:all`],
        event: `tickets-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`tickets:${data.documentKey._id}`],
        event: `tickets-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      output.push({
        rooms: [`tickets:${data.documentKey._id}`],
        event: `tickets-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`tickets:${data.documentKey._id}`],
        event: `tickets-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// export const isRelatedTicket = async (_id: string, user: reqUser) => {
//   if (user.role === "admin") return true;

//   return false;
// };
