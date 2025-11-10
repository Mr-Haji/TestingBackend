import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument } from "mongoose";
import { escapeRegex, getDateFromWords } from "@config/utils/misc";
import { IPurge } from "@defs/purge";
import { IRun } from "@defs/run";

export const processRunsFilter = async (filter: FilterQuery<IRun>) => {
  let duplicate_filter = { ...filter };

  duplicate_filter.deleted = { $ne: true };

  if (filter.date) {
    const date = getDateFromWords(filter.date);
    if (date) {
      duplicate_filter["date_executed"] = { $gte: date };
    }
    delete duplicate_filter.date;
  }

  if (filter.keyword) {
    filter.keyword = escapeRegex(filter.keyword);
    const regex = new RegExp(filter.keyword, "i");
    duplicate_filter["$or"] = [{ _id: regex }, { logs: regex }, { triggered_by: regex }];
    delete duplicate_filter.keyword;
  }

  return duplicate_filter;
};

export const processRawRuns = async (runs: Array<IRun | LeanDocument<IRun>>) => {
  const processed = [];

  for (const run of runs) {
    processed.push(run);
  }

  return processed;
};
