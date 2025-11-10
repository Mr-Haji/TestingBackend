import { ICity } from "@defs/city";
import City from "@models/City";
import { FilterQuery, QueryOptions } from "mongoose";

export const getCity = async (filter: FilterQuery<ICity> = {}, options: QueryOptions = {}) => {
  return await City.findOne(filter, null, options).lean();
};
