import { ISupportCategory } from "@defs/support_category";
import SupportCategory from "@models/SupportCategory";
import { FilterQuery, QueryOptions } from "mongoose";

export const getSupportCaetgories = async (filter: FilterQuery<ISupportCategory> = {}, options: QueryOptions = {}) => {
  options.sort ||= { active: 1 };
  return await SupportCategory.find(filter, null, options).lean();
};
