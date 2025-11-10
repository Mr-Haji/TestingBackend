import { getUserContainersFilters } from "@config/utils/filters";
import { escapeRegex, getDateFromWords, getTimestampKey, isID } from "@config/utils/misc";
import { IContainer } from "@defs/container";
import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument } from "mongoose";

export const processContainersFilter = (filter: FilterQuery<IContainer>, user: reqUser, forCounts?: boolean) => {
  let duplicate_filter = { ...filter };
  if (filter.keyword) {
    filter.keyword = escapeRegex(filter.keyword);
    const regex = new RegExp(filter.keyword, "i");
    duplicate_filter["$or"] = [
      { _id: regex },
      { "from_warehouse._id": regex },
      { "to_warehouse._id": regex },
      { "to_warehouse.city": regex },
      { "from_warehouse.city": regex },
    ];
    delete duplicate_filter.keyword;
  }

  if (filter.date) {
    const date = getDateFromWords(filter.date);
    if (date) {
      duplicate_filter[`timestamps.${getTimestampKey("containers", filter.status as string)}`] = { $gte: date };
    }
    delete duplicate_filter.date;
  }

  if (filter.from_date) {
    duplicate_filter["timestamps.updated"] = { $gte: new Date(+filter.from_date) };
    delete duplicate_filter.from_date;
  }

  if (filter.to_date) {
    duplicate_filter["timestamps.updated"] ??= {};
    duplicate_filter["timestamps.updated"].$lte = new Date(+filter.to_date);
    delete duplicate_filter.to_date;
  }

  if (isID("co", filter.keyword)) {
    duplicate_filter = { _id: filter.keyword };
    return duplicate_filter;
  }

  // @ts-ignore
  if (filter.status === "pinned") {
    duplicate_filter["pinners.user_id"] = user._id;
    delete duplicate_filter.status;
  }

  if (filter["to_warehouse._id"] === "self" && user.role === "warehouse") {
    duplicate_filter["to_warehouse._id"] = user.warehouse._id;
  }

  if (filter["from_warehouse._id"] === "self" && user.role === "warehouse") {
    duplicate_filter["from_warehouse._id"] = user.warehouse._id;
  }

  return getUserContainersFilters(user, duplicate_filter);
};

export const processRawContainers = async (containers: Array<IContainer | LeanDocument<IContainer>>, user: reqUser) => {
  const processed = [];

  for (const container of containers) {
    processed.push({
      ...container,
      pinned: container.pinners?.find(pinner => pinner.user_id === user._id),
      pinners: undefined,
    });
  }

  return processed;
  // return processed.sort((a, b) => {
  //   if (b.status === "pending") return 1;
  //   if (a.status === "pending") return -1;
  //   return new Date(b.timestamps?.created || 0).getTime() - new Date(a.timestamps?.created || 0).getTime();
  // });
};
