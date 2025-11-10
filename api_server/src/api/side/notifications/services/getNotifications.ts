import { INotification } from "@defs/notification";
import Notification from "@models/Notification";
import { FilterQuery, QueryOptions } from "mongoose";
import { processNotificationFilter } from "../utils/processing";
import { reqUser } from "@defs/request";
import { notifyUser } from "../utils";

export const getNotifications = async (filter: FilterQuery<INotification> = {}, options: QueryOptions = {}, user: reqUser) => {
  filter = await processNotificationFilter(filter, user);
  options.limit ||= 5;
  options.sort ||= { seen: 1 };

  return await Notification.find(filter, null, options).lean();
};
