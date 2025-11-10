import { IItem } from "@defs/item";
import { reqUser } from "@defs/request";
import Item from "@models/Item";
import { FilterQuery } from "mongoose";

export const getItemsCount = async (user: reqUser, filterType?: string) => {
  // @ts-ignore
  const filter: FilterQuery<IItem> = { status: { $nin: ["awaiting pickup", "undergoing pickup", "returned", "delivered"] } };

  if (user.role === "client") {
    filter["client._id"] = user.client._id;
  }

  if (user.role === "warehouse") {
    filter["warehouse._id"] = user.warehouse._id;
  }

  if (user.role === "deliverer") {
    filter["deliverer._id"] = user._id;
  }

  if (user.role === "followup" && user.followup.options.warehouses && user.followup.options.warehouses.length > 0) {
    filter["warehouse.user._id"] = { $in: user.followup.options.warehouses }
  }

  if (filterType === 'recently_scanned') {
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
    filter["last_inventory_scan.timestamp"] = { $gte: fourteenDaysAgo };
  }

  return await Item.countDocuments(filter);
};
