import { getUserContainersFilters } from "@config/utils/filters";
import { escapeRegex, getDateFromWords, getTimestampKey, isID } from "@config/utils/misc";
import { IUser } from "@defs/user";
import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument } from "mongoose";

export const processUsersFilter = (filter: FilterQuery<IUser>, user: reqUser) => {
  let duplicate_filter = { _id: { $ne: user._id }, role: { $ne: "bot" }, ...filter };

  if (filter.keyword) {
    filter.keyword = escapeRegex(filter.keyword);
    const regex = new RegExp(filter.keyword, "i");
    duplicate_filter["$or"] = [
      { _id: regex },
      { name: regex },
      { phone: regex },
      { role: regex },
      { "client._id": regex },
      { "warehouse._id": regex },
      { "deliverer.warehouse._id": regex },
    ];
    // @ts-ignore
    delete duplicate_filter.keyword;
  }

  if (filter.role) {
    duplicate_filter["role"] = filter.role;
    delete filter.role;
  }

  if (filter.isMainUser === false) {
    duplicate_filter.isMainUser = { $ne: true };
  }

  return duplicate_filter;
};

export const processRawUsers = async (users: Array<IUser | LeanDocument<IUser>>) => {
  const processed = [];

  for (const user of users) {
    processed.push(user);
  }

  return processed;
};
