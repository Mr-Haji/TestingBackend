import { reqUser } from "@defs/request";
import { FilterQuery } from "mongoose";
import { IAutoSMS } from "../../../../config/linked/types/auto_sms";

export const processAutoSmsFilter = async (filter: FilterQuery<IAutoSMS>, user: reqUser) => {
  let duplicate_filter = { ...filter };

  if (user.role === "client") {
    duplicate_filter["$or"] = [{ "client._id": user.client._id }, { client: { $exists: false } }];
  }

  if (user.role !== "client") {
    duplicate_filter["client"] = { $exists: false };
  }

  return duplicate_filter;
};
