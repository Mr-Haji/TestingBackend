import { INotification } from "@defs/notification";
import { reqUser } from "@defs/request";
import { IStreamEvent } from "@defs/streams";
import Notification from "@models/Notification";

export const watchNotifications = (io: any) => {
  const stream = Notification.watch(undefined, { fullDocument: "updateLookup" });
  console.log("[stream] watching 'notifications' collection...");

  stream.on("error", err => {
    console.log("!! watchNotifications Stream Error: ", err);
  });

  stream.on("close", () => {
    console.log("!! watchNotifications Stream Close");
  });

  stream.on("end", () => {
    console.log("!! watchNotifications Stream Close");
  });

  stream.on("change", async (data: any) => {
    const ioOutput = getIOOutput(data);
    ioOutput.forEach(out => console.log(`_${Date.now()}__${out.event}`));
    ioOutput.forEach(out => io.to(out.rooms).emit(out.event, out.body));
  });
};

type returnOutput = { rooms: string[]; event: string; body: object }[];

function getIOOutput(data: IStreamEvent<INotification>): returnOutput {
  const output: returnOutput = [];

  switch (data.operationType) {
    case "insert":
      if (!data.fullDocument) return [];
      output.push({
        rooms: [`notifications:${data.fullDocument?.user._id}`],
        event: `notifications-${data.operationType}`,
        body: { fullDocument: data.fullDocument },
      });
      break;
    case "delete":
      output.push({
        rooms: [`notifications:${data.fullDocument?.user._id}`],
        event: `notifications-${data.operationType}`,
        body: { _id: data.documentKey._id },
      });
      break;
    case "update":
      output.push({
        rooms: [`notifications:${data.fullDocument?.user._id}`],
        event: `notifications-${data.operationType}`,
        body: { _id: data.documentKey._id, updateDescription: data.updateDescription },
      });
      break;
    case "replace":
      output.push({
        rooms: [`notifications:${data.fullDocument?.user._id}`],
        event: `notifications-${data.operationType}`,
        body: { _id: data.documentKey._id, fullDocument: data.fullDocument },
      });
      break;
    default:
      console.log(`wtf is operation: ${data.operationType}`);
      return [];
  }
  return output;
}

// exp

export const isRelatedNotification = async (_id: string, user: reqUser) => {
  if (user.role === "admin") return true;
  if (user.role === "followup") return true;
  if (user.role === "warehouse") {
    return true;
  }
  return false;
};
