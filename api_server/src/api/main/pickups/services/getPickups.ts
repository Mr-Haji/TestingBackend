import { IPickup } from "@defs/pickup";
import { reqUser } from "@defs/request";
import Pickup from "@models/Pickup";
import { FilterQuery, QueryOptions } from "mongoose";
import { processPickupsFilter, processRawPickups } from "../utils/processing";

export const getPickups = async (
  filter: FilterQuery<IPickup> = {},
  options: QueryOptions = {},
  user: reqUser,
  skipFilters?: boolean
) => {
  options.projection ??= { events: { $slice: -1 }, messages: { $slice: -1 } };

  // options.sort ??= { "timestamps.updated": -1 };

  // if (user.role === "client") options.sort["timestamps.last_staff_message"] = -1;
  // else options.sort["timestamps.last_client_message"] = -1;

  // if (user.role === "warehouse") {
  //   options.sort.deliverer = 1;
  // }

  if (user.role === "followup" && user.followup.options.warehouses && user.followup.options.warehouses.length) {
    filter["warehouse.user._id"] = { $in: user.followup.options.warehouses };
  }

  if (!skipFilters) {
    filter = await processPickupsFilter(filter, user);
  }

  const pickups = await Pickup.find(filter, undefined, options).lean();
  return await processRawPickups(pickups, user);
};
