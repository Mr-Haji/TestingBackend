import { IRun } from "@linked/types/run";
import Run from "@models/Run";
import { FilterQuery, QueryOptions } from "mongoose";
import { processRawRuns, processRunsFilter } from "../utils/processing";

export const getRuns = async (filter: FilterQuery<IRun> = {}, options: QueryOptions = {}) => {
  options.sort ||= { date_executed: -1 };

  filter = await processRunsFilter(filter);
  const runs = await Run.find(filter, undefined, options);

  return await processRawRuns(runs);
};
