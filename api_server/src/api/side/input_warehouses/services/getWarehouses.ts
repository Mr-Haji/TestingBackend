import { IWarehouse } from "@defs/warehouse";
import { reqUser } from "@defs/request";
import User from "@models/User";
import { FilterQuery, QueryOptions, connection } from "mongoose";
import { processWarehousesFilter, processRawWarehouses } from "../utils/processing";

export const getWarehouses = async (filter: FilterQuery<IWarehouse> = {}, options: QueryOptions = {}, user: reqUser) => {
  // implement caching
  filter = processWarehousesFilter(filter, user);

  const warehouse_ids = await connection.collection("users").distinct("warehouse._id", { role: "warehouse" });

  const users = await User.find(
    { ...filter, role: "warehouse", "warehouse._id": { $in: warehouse_ids }, isMainUser: true },
    undefined,
    {
      ...options,
      projection: "warehouse",
    }
  ).lean();

  return await processRawWarehouses(
    users.map(user => user.warehouse!),
    user
  );
};
