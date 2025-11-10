import { reqUser } from "@defs/request";
import { FilterQuery, QueryOptions } from "mongoose";
import { IAutoSMS } from "../../../../config/linked/types/auto_sms";
import { processAutoSmsFilter } from "../utils/processing";
import AutoSMS from "../../../../config/linked/models/AutoSMS";

export const getAutoSms = async (
  filter: FilterQuery<IAutoSMS> = {},
  options: QueryOptions = {},
  user: reqUser,
  skipFilters?: boolean
) => {
  if (!skipFilters) {
    filter = await processAutoSmsFilter(filter, user);
  }

  const autoSms = await AutoSMS.find(filter, undefined, options).lean();
  return autoSms;
};
