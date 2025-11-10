import { IAutoMessage } from "@defs/auto_message";
import AutoMessage from "@models/AutoMessage";
import { FilterQuery, QueryOptions } from "mongoose";

export const getAutoMessages = async (filter: FilterQuery<IAutoMessage> = {}, options: QueryOptions = {}) => {
  options.sort ||= { active: 1 };
  return await AutoMessage.find(filter, null, options).lean();
};
