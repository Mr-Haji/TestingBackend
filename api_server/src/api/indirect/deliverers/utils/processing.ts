import { IDeliverer } from "@defs/deliverer";
import Cycle from "@models/Cycle";
import { IUser } from "@defs/user";
import { reqUser } from "@defs/request";
import { AnyObject, FilterQuery, LeanDocument } from "mongoose";
import { escapeRegex } from "@config/utils/misc";
import Item from "@models/Item";

export type DelivererUsers = Array<(IUser & { role: "deliverer" }) | LeanDocument<IUser & { role: "deliverer" }>>;

export const processDeliverersFilter = (filter: FilterQuery<IUser & { role: "deliverer" }> & any, user: reqUser) => {
  let duplicate_filter: FilterQuery<IUser> = { ...filter, role: "deliverer" };

  if (filter.keyword) {
    filter.keyword = escapeRegex(filter.keyword);
    const regex = new RegExp(filter.keyword, "i");
    duplicate_filter["$or"] = [
      { _id: regex },
      { name: regex },
      { phone: regex },
      { government_id: regex },
      { "deliverer.warehouse._id": regex },
      { "deliverer.warehouse.city": regex },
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
        break;
      case "active":
        duplicate_filter["active"] = true;
        duplicate_filter["deleted"] = { $ne: true };
        break;
      default:
        console.log(`unhandled status: ${filter.status}`);
        break;
    }
    delete duplicate_filter.status;
  }

  if (user.role === "warehouse") {
    duplicate_filter["deliverer.warehouse._id"] = user.warehouse._id;
  }

  return duplicate_filter;
};

export const processRawDeliverers = async (
  deliverers: Array<(IUser & { role: "deliverer" }) | LeanDocument<IUser & { role: "deliverer" }>> & any,
  user: reqUser
) => {
  const processed = [];

  for (const deliverer of deliverers) {
    processed.push({
      ...deliverer,
      cycle: await Cycle.findOne({ "from.deliverer._id": deliverer._id, status: "active" }, "total").lean(),
      free_items: await Item.countDocuments({
        "deliverer._id": deliverer._id,
        status: "with deliverer",
        reserved_order: { $exists: false },
        reserved_transfer: { $exists: false },
      }),
      reserved_items: await Item.countDocuments({
        "deliverer._id": deliverer._id,
        status: "with deliverer",
        $or: [{ reserved_order: { $exists: true } }, { reserved_transfer: { $exists: true } }],
      }),
    });
  }

  return processed;
};

export const countTotalCyclesForDeliverers = async (
  deliverers: DelivererUsers,
  user: reqUser
) => {
  const delivererIds = deliverers.map(d => d._id);

  const totalCycleSum = await Cycle.aggregate([
    { $match: { "from.deliverer._id": { $in: delivererIds }, status: "active" } },
    { $group: { _id: null, total: { $sum: "$total" } } }
  ]);
  
  // Convert cycleTotals to a lookup object
  const total = totalCycleSum.length ? totalCycleSum[0].total : 0;

  return { total };
};
