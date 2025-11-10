import { escapeRegex } from "@config/utils/misc";
import { IItem } from "@defs/item";
import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument } from "mongoose";

export const processItemsFilter = (filter: FilterQuery<IItem>, user: reqUser) => {
  let duplicate_filter = { ...filter };

  if (filter.keyword) {
    const regex = new RegExp(escapeRegex(filter.keyword), "i");
    duplicate_filter["$or"] = [{ _id: regex }];
    delete duplicate_filter.keyword;
  }

  switch (user.role) {
    case "client":
      duplicate_filter["client._id"] = user.client._id;
      break;
    case "warehouse":
      duplicate_filter["warehouse._id"] = user.warehouse._id;
      break;
    case "deliverer":
      duplicate_filter["deliverer._id"] = user._id;
      break;
    default:
      break;
  }

  return duplicate_filter;
};

export const processRawItems = async (items: Array<IItem | LeanDocument<IItem>>, user: reqUser) => {
  const processed = [];

  for (const item of items) {
    processed.push(item);
  }

  return processed;
};
