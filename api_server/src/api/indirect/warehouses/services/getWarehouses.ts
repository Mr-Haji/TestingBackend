import { IUser } from "@defs/user";
import { reqUser } from "@defs/request";
import User from "@models/User";
import { FilterQuery, QueryOptions } from "mongoose";
import { processWarehousesFilter, processRawWarehouses } from "../utils/processing";

export const getWarehouses = async (filter: FilterQuery<IUser> = {}, options: QueryOptions = {}, user: reqUser) => {
  filter = processWarehousesFilter(filter, user);
  if (user.role === "followup") {
    options.projection ??= {};
    options.projection["name"] = 1;
    options.projection["phone"] = 1;
    options.projection["active"] = 1;
    options.projection["timestamps"] = 1;
    options.projection["warehouse._id"] = 1;
    options.projection["warehouse.name"] = 1;
    options.projection["warehouse.city"] = 1;
    options.projection["warehouse.working_cities"] = 1;
    options.projection["warehouse.city_metadata"] = 1;
    options.projection["warehouse.main"] = 1;
    options.projection["warehouse.active"] = 1;
    options.projection["warehouse.timestamps"] = 1;
  }
  const warehouses = await User.find(filter, undefined, options).lean();
  return await processRawWarehouses(warehouses, user);
};
