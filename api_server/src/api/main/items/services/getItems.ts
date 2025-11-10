import { IItem } from "@defs/item";
import { reqUser } from "@defs/request";
import Item from "@models/Item";
import { FilterQuery, QueryOptions } from "mongoose";
import { processItemsFilter, processRawItems } from "../utils/processing";

export const getItems = async (
  filter: FilterQuery<IItem> = {},
  options: QueryOptions = {},
  user: reqUser,
  skipFilters?: boolean
) => {
  options.projection ??= { events: { $slice: -1 } };

  if (filter.skipFilters) {
    delete filter.skipFilters;
    skipFilters = true;
  }

  if (!skipFilters) filter = await processItemsFilter(filter, user);
  const items = await Item.find(filter, undefined, options).lean();
  return await processRawItems(items, user);
};
