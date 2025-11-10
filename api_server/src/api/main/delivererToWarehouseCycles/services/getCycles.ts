import { ICycle } from "@defs/cycle";
import { reqUser } from "@defs/request";
import Cycle from "@models/Cycle";
import { FilterQuery, QueryOptions } from "mongoose";
import { processCyclesFilter, processRawCycles } from "../utils/processing";

export const getCycles = async (filter: FilterQuery<ICycle> = {}, options: QueryOptions = {}, user: reqUser) => {
  filter = processCyclesFilter(filter, user);
  options.sort ??= {};
  options.sort["timestamps.started"] = -1;
  const cycles = await Cycle.find(filter, undefined, options).lean();
  return processRawCycles(cycles, user);
};
