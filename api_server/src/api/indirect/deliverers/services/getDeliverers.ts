import { IUser } from "@defs/user";
import { reqUser } from "@defs/request";
import User from "@models/User";
import { FilterQuery, QueryOptions } from "mongoose";
import {
  countTotalCyclesForDeliverers,
  DelivererUsers,
  processDeliverersFilter,
  processRawDeliverers,
} from "../utils/processing";

export const getDeliverers = async (
  filter: FilterQuery<IUser & { role: "deliverer" }> = {},
  options: QueryOptions = {},
  user: reqUser
) => {
  // @ts-ignore
  filter = processDeliverersFilter(filter, user);
  const deliverers = await User.find(filter, undefined, options).lean();
  return await processRawDeliverers(deliverers, user);
};

export const getDeliverersTotalCycles = async (
  filter: FilterQuery<IUser & { role: "deliverer" }> = {},
  options: QueryOptions = {},
  user: reqUser
) => {
  // @ts-ignore
  filter = processDeliverersFilter(filter, user);
  const deliverers: DelivererUsers = await User.find(filter, { _id: 1 }, options).lean();
  return await countTotalCyclesForDeliverers(deliverers, user);
};
