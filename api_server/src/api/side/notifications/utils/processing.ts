import { getUserNotificationFilters, getUserPickupFilters } from "@config/utils/filters";
import { reqUser } from "@defs/request";
import { FilterQuery } from "mongoose";

import { INotification } from "@defs/notification";

export const processNotificationFilter = async (filter: FilterQuery<INotification>, user: reqUser) => {
  let duplicate_filter = { ...filter };
  if (filter.seen) {
    duplicate_filter["seen"] = ["0", "false", "no"].includes(filter.seen + "") ? false : true;
  }

  if (filter.from_date) {
    duplicate_filter["timestamps.created"] = { $gte: new Date(+filter.from_date) };
    delete duplicate_filter.from_date;
  }

  if (filter.to_date) {
    duplicate_filter["timestamps.created"] ??= {};
    duplicate_filter["timestamps.created"].$lte = new Date(+filter.to_date);
    delete duplicate_filter.to_date;
  }

  return getUserNotificationFilters(user, duplicate_filter);
};
