import { ISnapshot } from "@defs/snapshot";
import Snapshot from "@models/Snapshot";
import { FilterQuery, QueryOptions } from "mongoose";

export const getSnapshots = async (filter: FilterQuery<ISnapshot> = {}, options: QueryOptions = {}) => {
  const snapshots = await Snapshot.find(filter, undefined, options).lean();
  return snapshots;
};
