import { IWarehouse } from "@defs/warehouse";
import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument } from "mongoose";
import { escapeRegex } from "@config/utils/misc";

export const processWarehousesFilter = (filter: FilterQuery<IWarehouse>, user: reqUser) => {
  let duplicate_filter = { ...filter };
  if (filter.keyword) {
    // const regex = new RegExp(escapeRegex(filter.keyword), "i");;
    // duplicate_filter["$or"] = [{ _id: regex }, { "brand.name": regex }];
    // delete duplicate_filter.keyword;
  }

  for (const key in duplicate_filter) {
    duplicate_filter[`warehouse.${key}`] = duplicate_filter[key];
    delete duplicate_filter[key];
  }

  duplicate_filter["active"] = true;

  return duplicate_filter;
};

export const processRawWarehouses = async (warehouses: Array<IWarehouse | LeanDocument<IWarehouse>>, user: reqUser) => {
  const processed = [];

  for (const warehouse of warehouses) {
    processed.push({
      ...warehouse,
    });
  }

  return processed;
};
