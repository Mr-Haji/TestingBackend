import { IUser } from "@defs/user";
import { reqUser } from "@defs/request";
import User from "@models/User";
import { FilterQuery, QueryOptions } from "mongoose";
import { processClientsFilter, processRawClients } from "../utils/processing";

export const getClients = async (filter: FilterQuery<IUser> = {}, options: QueryOptions = {}, user: reqUser) => {
  filter = processClientsFilter(filter, user);
  options.sort ??= { "timestamps.created": -1 };
  const clients = await User.find(filter, undefined, options).lean();
  return await processRawClients(clients, user);
};
