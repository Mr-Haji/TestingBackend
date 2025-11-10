import { IClient } from "@defs/client";
import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument } from "mongoose";
import { escapeRegex } from "@config/utils/misc";
import { IUser } from "@defs/user";

export const processClientsFilter = (filter: FilterQuery<IClient>, user: reqUser) => {
  let duplicate_filter = { ...filter };
  if (filter.keyword) {
    const regex = new RegExp(escapeRegex(filter.keyword), "i");
    duplicate_filter["$or"] = [{ _id: regex }, { "brand.name": regex }];
    delete duplicate_filter.keyword;
  }

  for (const key in duplicate_filter) {
    duplicate_filter[`client.${key}`] = duplicate_filter[key];
    delete duplicate_filter[key];
  }

  duplicate_filter["active"] = true;

  return duplicate_filter as FilterQuery<IUser & { role: "client" }>;
};

export const processRawClients = async (clients: Array<IClient | LeanDocument<IClient>>, user: reqUser) => {
  const processed = [];

  for (const client of clients) {
    processed.push({
      ...client,
    });
  }

  return processed;
};
