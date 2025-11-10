import { IContainer } from "@defs/container";
import { reqUser } from "@defs/request";
import Container from "@models/Container";
import { FilterQuery, QueryOptions } from "mongoose";
import { processContainersFilter, processRawContainers } from "../utils/processing";

export const getContainers = async (filter: FilterQuery<IContainer> = {}, options: QueryOptions = {}, user: reqUser) => {
  options.projection ??= { events: { $slice: -1 }, messages: { $slice: -1 } };

  options.sort ??= {};
  options.sort["timestamps.updated"] = -1;

  filter = await processContainersFilter(filter, user);
  const containers = await Container.find(filter, undefined, options).lean();
  return await processRawContainers(containers, user);
};
