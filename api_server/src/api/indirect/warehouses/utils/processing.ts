import { IUser } from "@defs/user";
import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument } from "mongoose";
import { escapeRegex } from "@config/utils/misc";
import Item from "@models/Item";

export const processWarehousesFilter = (filter: FilterQuery<IUser & { role: "warehouse" }> & any, user: reqUser) => {
  let duplicate_filter: FilterQuery<IUser> = { ...filter, role: "warehouse", isMainUser: true };

  if (filter.keyword) {
    filter.keyword = escapeRegex(filter.keyword);
    const regex = new RegExp(filter.keyword, "i");
    duplicate_filter["$or"] = [
      { _id: regex },
      { "warehouse._id": regex },
      { "warehouse.name": regex },
      { name: regex },
      { phone: regex },
      { government_id: regex },
      { "warehouse.city": regex },
      { "warehouse.working_cities": regex },
    ];
    delete duplicate_filter.keyword;
  }

  if (filter.status) {
    switch (filter.status) {
      case "deleted":
        duplicate_filter["deleted"] = true;
        break;
      case "inactive":
        duplicate_filter["active"] = false;
        duplicate_filter["deleted"] = { $ne: true };
        break;
      case "active":
        duplicate_filter["active"] = true;
        duplicate_filter["deleted"] = { $ne: true };
        duplicate_filter["warehouse.active"] = true;
        break;
      default:
        break;
    }
    delete duplicate_filter.status;
  }

  return duplicate_filter;
};

export const processRawWarehouses = async (
  users: Array<(IUser & { role: "warehouse" }) | LeanDocument<IUser & { role: "warehouse" }>> & any,
  reqUser: reqUser
) => {
  const processed = [];

  for (const user of users) {
    processed.push({
      ...user,
      available_items:
        reqUser.role === "followup"
          ? 0
          : await Item.countDocuments({
              "warehouse._id": user.warehouse!._id,
              status: "available",
            }),
      unavailable_items:
        reqUser.role === "followup"
          ? 0
          : await Item.countDocuments({
              "warehouse._id": user.warehouse!._id,
              $or: [{ status: "with deliverer" }, { status: "undergoing transfer" }],
            }),
    });
  }

  return processed;
};
