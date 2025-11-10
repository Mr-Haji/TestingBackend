import { IFees } from "@defs/fees";
import Fees from "@models/Fees";
import { FilterQuery, QueryOptions } from "mongoose";

export const getFees = async (filter: FilterQuery<IFees> = {}, options: QueryOptions = {}) => {
  options.sort ||= { active: 1 };
  return await Fees.find(filter, null, options).lean();
};
