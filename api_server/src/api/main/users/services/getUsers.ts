import { IUser } from "@defs/user";
import { reqUser } from "@defs/request";
import User from "@models/User";
import { FilterQuery, QueryOptions } from "mongoose";
import { processUsersFilter, processRawUsers } from "../utils/processing";

export const getUsers = async (filter: FilterQuery<IUser> = {}, options: QueryOptions = {}, user: reqUser) => {
  // @ts-ignore
  filter = processUsersFilter(filter, user);
  const users = await User.find(filter, null, options).lean();
  return await processRawUsers(users);
};
