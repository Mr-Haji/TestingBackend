import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument, connection } from "mongoose";
import { escapeRegex, getDateFromWords } from "@config/utils/misc";
import { IPurge } from "@defs/purge";
import { getWarehouseCities } from "@modulesB/input_warehouses/utils";
import { getWarehouseByUserIds } from ".";

export const processPurgesFilter = async (filter: FilterQuery<IPurge>, user: reqUser) => {
  let duplicate_filter = { ...filter };

  duplicate_filter.deleted = { $ne: true };

  if (filter.date) {
    const date = getDateFromWords(filter.date);
    if (date) {
      duplicate_filter["timestamps.created"] = { $gte: date };
    }
    delete duplicate_filter.date;
  }

  if (filter.keyword) {
    filter.keyword = escapeRegex(filter.keyword);
    const regex = new RegExp(filter.keyword, "i");
    duplicate_filter["$or"] = [
      { _id: regex },
      { description: regex },
      { "client._id": regex },
      { "client.brand.name": regex },
      { "warehouse._id": regex },
      { "products.product.name": regex },
    ];
    delete duplicate_filter.keyword;
  }

  if (user.role === "client") {
    duplicate_filter["client._id"] = user.client._id;
    duplicate_filter["show_client"] = true
  }

  if (user.role === "warehouse") {
    duplicate_filter["warehouse._id"] = user.warehouse._id;
  }

  if (user.role === "deliverer") {
    duplicate_filter["deliverer._id"] = user._id;
  }

  if (user.role === "followup" && user.followup.options.warehouses && user.followup.options.warehouses.length > 0) {
    const warehouseIds = await getWarehouseByUserIds(user.followup.options.warehouses);
    duplicate_filter["warehouse._id"] = { $in: warehouseIds };
  }

  if (filter.from_date) {
    duplicate_filter["timestamps.created"] = { $gte: new Date(+filter.from_date) };
    delete duplicate_filter.from_date;
  }

  if (filter.to_date) {
    duplicate_filter["timestamps.created"] ??= {};
    duplicate_filter["timestamps.created"].$lte = new Date(+filter.to_date);
    delete duplicate_filter.to_date;
  }

  //support rating filter
  if (filter.supportRating && filter.supportRating != "all") {
    duplicate_filter["rating.support"] = filter.supportRating;
  }
  delete duplicate_filter["supportRating"];

  if (filter.supportCategory && filter.supportCategory != "all") {
    duplicate_filter["support_requests"] = {
      $elemMatch: {
        category: filter.supportCategory,
      },
    };

    if (filter.supportSubCategory) {
      (duplicate_filter["support_requests"].$elemMatch as { category: string; sub_category?: string }).sub_category = filter.supportSubCategory;
    }
  }

  delete duplicate_filter["supportCategory"];
  delete duplicate_filter["supportSubCategory"];

  if (filter.warehouse) {
    duplicate_filter["warehouse._id"] = filter.warehouse;
    delete duplicate_filter.warehouse;
  }

  return duplicate_filter;
};

export const processRawPurges = async (purges: Array<IPurge | LeanDocument<IPurge>>, user: reqUser) => {
  const processed = [];

  for (const purge of purges) {
    processed.push(purge);
  }

  return processed;
};
