import { INotification } from "@defs/notification";
import { IUser } from "@defs/user";
import Notification from "@models/Notification";
import User from "@models/User";
import { ClientSession, FilterQuery } from "mongoose";
import { Client } from "onesignal-node";

let oneSignalClient: Client;

export const seeNotifications = async (user_id: string, ids: string[]) => {
  return await Notification.updateMany(
    { _id: { $in: ids }, "user._id": user_id, seen: false },
    { $set: { seen: true, "timestamps.seen": new Date() } }
  );
};

export const unseeNotifications = async (user_id: string, ids: string[]) => {
  return await Notification.updateMany(
    { _id: { $in: ids }, "user._id": user_id, seen: true },
    { $set: { seen: false }, $unset: { "timestamps.seen": "" } }
  );
};

export const notifyUser = async (
  filter: FilterQuery<IUser>,
  notifBody: Omit<INotification, "_id" | "user" | "timestamps" | "seen">,
  session?: ClientSession
) => {
  const users = await User.find(filter, "_id name role").lean();
  for (const user of users) {
    if (notifBody.type !== "message") {
      await Notification.create([{ ...notifBody, user }], { session });
      continue;
    }
    await Notification.updateOne(
      { "user._id": user._id, type: "message", link: notifBody.link },
      {
        $set: {
          user,
          seen: false,
          "timestamps.created": new Date(),
          ...notifBody,
        },
        $unset: { "timestamps.seen": "" },
      },
      { upsert: true, session }
    );
  }

  if (notifBody.push) {
    return await sendPushNotification(
      users.map(u => u._id),
      notifBody
    );
  }
};

export const sendPushNotification = async (user_ids: string[], notifBody: Partial<INotification>) => {
  oneSignalClient ??= new Client(process.env.ONESIGNAL_APP_ID!, process.env.ONESIGNAL_API_KEY!);

  oneSignalClient.createNotification({
    chrome_web_icon: undefined,
    chrome_web_badge: undefined,
    include_external_user_ids: user_ids,
    headings: getHeadings(notifBody),
    contents: getContents(notifBody),
    url: getUrl(notifBody),
  });
};

function getHeadings(notifBody: Partial<INotification>) {
  return { en: "hello", fr: "bonjour" };
}

function getContents(notifBody: Partial<INotification>) {
  return { en: "content", fr: "contenu" };
}

function getUrl(notifBody: Partial<INotification>) {
  return "http://localhost:3000";
}
