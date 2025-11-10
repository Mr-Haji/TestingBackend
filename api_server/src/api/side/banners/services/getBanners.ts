import { IBanner } from "@defs/banner";
import Banner from "@models/Banner";
import { FilterQuery, QueryOptions } from "mongoose";

export const getBanners = async (filter: FilterQuery<IBanner> = {}, options: QueryOptions = {}) => {
  options.sort ||= { active: 1 };
  return await Banner.find(filter, null, options).lean();
};
