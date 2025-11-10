import { IUser } from "@defs/user";
import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument } from "mongoose";
import { escapeRegex } from "@config/utils/misc";

export const processClientsFilter = (filter: FilterQuery<IUser & { role: "client" }> & any, user: reqUser) => {
  let duplicate_filter: FilterQuery<IUser> = { ...filter, role: "client", isMainUser: true };

  duplicate_filter["deleted"] = { $ne: true };

  if (filter.keyword) {
    filter.keyword = escapeRegex(filter.keyword);
    const regex = new RegExp(filter.keyword, "i");
    duplicate_filter["$or"] = [
      { _id: regex },
      { name: regex },
      { phone: regex },
      { government_id: regex },
      { "client._id": regex },
      { "client.brand.name": regex },
      { "client.bank.number": regex },
    ];
    delete duplicate_filter.keyword;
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

  if (filter.status) {
    switch (filter.status) {
      case "deleted":
        duplicate_filter["deleted"] = true;
        break;
      case "inactive":
        duplicate_filter["active"] = false;
        break;
      case "not verified":
        duplicate_filter["identity_verified"] = false;
        break;
      case "active":
        duplicate_filter["identity_verified"] = true;
        duplicate_filter["active"] = true;
        break;
      case "unassigned":
        // if main commercial filters 'unassigned' status,
        if (user.role === "commercial") {
          duplicate_filter["client.assigned_commercial"] = { $exists: false };
          duplicate_filter["identity_verified"] = true;
          duplicate_filter["active"] = true;
        }
        // if main followup filters 'unassigned' status,
        if (user.role === "followup") {
          duplicate_filter["client.assigned_followup"] = { $exists: false };
        }
        break;
      case "assigned":
        if (user.role === "commercial") {
          duplicate_filter["client.assigned_commercial"] = { $exists: true };
          duplicate_filter["identity_verified"] = true;
          duplicate_filter["active"] = true;
        }
        if (user.role === "followup") {
          duplicate_filter["client.assigned_followup"] = { $exists: true };
        }
        break;
      default:
        break;
    }
    delete duplicate_filter.status;
  }

  if (user.role === "commercial" && !user.isMainUser) {
    duplicate_filter["client.assigned_commercial._id"] = user._id;
  }

  if (user.role === "followup") {
    // for followup only show active clients
    duplicate_filter["identity_verified"] = true;
    duplicate_filter["active"] = true;
    if (!user.isMainUser) {
      duplicate_filter["client.assigned_followup._id"] = user._id;
    }
  }

  if (filter.tags) {
    if (filter.tags === "none") {
      duplicate_filter["client.tags.0"] = { $exists: false };
    } else {
      duplicate_filter["client.tags.color"] = filter.tags;
    }
    delete duplicate_filter.tags;
  }

  return duplicate_filter;
};

export const processRawClients = async (
  clients: Array<(IUser & { role: "client" }) | LeanDocument<IUser & { role: "client" }>> & any,
  user: reqUser
) => {
  const processed = [];

  // for (const { client, ...rest } of clients) {
  //   processed.push({ ...client, mainUser: rest });
  // }

  for (const user of clients as (IUser & { role: "client" })[]) {
    processed.push(user);
  }

  return processed;
};
