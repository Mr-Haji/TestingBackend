import { ITransfer } from "@defs/transfer";
import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument } from "mongoose";
import { escapeRegex, getDateFromWords, getTimestampKey, isID } from "@config/utils/misc";
import { getUserTransferFilters } from "@config/utils/filters";
import { getWarehouseCities } from "@modulesB/input_warehouses/utils";
import { getWarehouseByUserIds } from "@modulesA/purges/utils";

export const processTransfersFilter = async (filter: FilterQuery<ITransfer>, user: reqUser, forCounts?: boolean) => {
  let duplicate_filter = { ...filter };
  if (filter.keyword) {
    filter.keyword = escapeRegex(filter.keyword);
    const regex = new RegExp(filter.keyword, "i");
    duplicate_filter["$or"] = [
      { _id: regex },
      { from_city: regex },
      { to_city: regex },
      { "warehouse._id": regex },
      { "client._id": regex },
      { "client.brand.name": regex },
      { "products.product.name": regex },
      { "order._id": regex },
      { "products.product._id": regex },
    ];
    delete duplicate_filter.keyword;
  }

  if (filter.date) {
    const date = getDateFromWords(filter.date);
    if (date) {
      duplicate_filter[`timestamps.${getTimestampKey("transfers", filter.status as string)}`] = { $gte: date };
    }
    delete duplicate_filter.date;
  }

  if (filter.from_date) {
    duplicate_filter["timestamps.updated"] = { $gte: new Date(+filter.from_date) };
    delete duplicate_filter.from_date;
  }

  if (filter.to_date) {
    duplicate_filter["timestamps.updated"] ??= {};
    duplicate_filter["timestamps.updated"].$lte = new Date(+filter.to_date);
    delete duplicate_filter.to_date;
  }

  // @ts-ignore
  if (filter.status === "deleted") {
    delete duplicate_filter["status"];
    duplicate_filter["deleted"] = true;
  } else {
    if (!forCounts) duplicate_filter["deleted"] = { $ne: true };
  }

  // @ts-ignore
  if (filter.status === "pinned") {
    duplicate_filter["pinners.user_id"] = user._id;
    delete duplicate_filter.status;
    // when pinned is selected include delete data
    if (["admin", "followup", "commercial"].includes(user.role)) {
      delete duplicate_filter["deleted"];
    }
  }

  if (isID("tr", filter.keyword)) {
    duplicate_filter = { _id: filter.keyword };
    if (user.role !== "client") return duplicate_filter;
  }

  if (filter.warehouse) {
    // @ts-ignore
    if (filter.warehouse === "none") {
      const all_cities: string[] = [];
      duplicate_filter["to_city"] = { $nin: all_cities };
      delete duplicate_filter.warehouse;
    } else {
      const working_cities = await getWarehouseCities(filter.warehouse as string);
      duplicate_filter["to_city"] = { $in: working_cities };
      delete duplicate_filter.warehouse;
    }
  }

  if (filter.tags) {
    // @ts-ignore
    if (filter.tags === "none") {
      duplicate_filter["tags.0"] = { $exists: false };
    } else {
      duplicate_filter["tags.color"] = filter.tags;
    }
    delete duplicate_filter.tags;
  }

  if (user.role === "warehouse" && user.warehouse.options.warehouses && user.warehouse.options.warehouses.length) {
    const warehouseIds = await getWarehouseByUserIds(user.warehouse.options.warehouses);
    duplicate_filter["to_warehouse._id"] = { $in: warehouseIds };
  }

  if (filter["products.refr"] === "exists") {
    delete duplicate_filter["products.refr"];
    duplicate_filter["products.product.refr"] = { $exists: true };
  } else if (filter["products.refr"] === "not_exists") {
    delete duplicate_filter["products.refr"];
    duplicate_filter["products.product.refr"] = { $exists: false };
  } else {
    delete duplicate_filter["products.product.refr"];
  }

  return getUserTransferFilters(user, duplicate_filter);
};

export const processRawTransfers = async (transfers: Array<ITransfer | LeanDocument<ITransfer>>, user: reqUser) => {
  const processed = [];

  for (const transfer of transfers) {
    processed.push({
      ...transfer,
      status: transfer.deleted ? "deleted" : transfer.status,
      pinned: transfer.pinners?.find(pinner => pinner.user_id === user._id),
      pinners: undefined,
    });
  }

  return processed;
};
