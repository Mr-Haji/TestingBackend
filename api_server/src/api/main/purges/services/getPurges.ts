import { IPurge } from "@defs/purge";
import { reqUser } from "@defs/request";
import Purge from "@models/Purge";
import { FilterQuery, QueryOptions } from "mongoose";
import { processPurgesFilter, processRawPurges } from "../utils/processing";

export const getPurges = async (filter: FilterQuery<IPurge> = {}, options: QueryOptions = {}, user: reqUser) => {
  options.sort ||= { "timestamps.created": -1 };

  filter = await processPurgesFilter(filter, user);

  const purges = await Purge.find(filter, undefined, options);

  return await processRawPurges(purges, user);
};
