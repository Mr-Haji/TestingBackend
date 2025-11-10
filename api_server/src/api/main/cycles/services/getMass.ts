import Cycle from "@models/Cycle";
import { ICycle } from "@defs/cycle";
import { FilterQuery, QueryOptions } from "mongoose";

export const getMass = async (filter: FilterQuery<ICycle> = {}, options: QueryOptions = {}) => {
  const clientCycles = await Cycle.find(
    { ...filter, status: "active", "from.account": "admin", "to.account": "client" },
    "to.client total",
    options
  ).lean();

  return clientCycles;
};
