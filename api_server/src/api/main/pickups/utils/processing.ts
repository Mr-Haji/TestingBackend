import { getUserPickupFilters } from "@config/utils/filters";
import { escapeRegex, getDateFromWords, getTimestampKey, isID, isPhone } from "@config/utils/misc";
import { IPickup } from "@defs/pickup";
import { reqUser } from "@defs/request";
import User from "@models/User";
import { FilterQuery, LeanDocument } from "mongoose";
import { getWarehouseCities } from "@modulesB/input_warehouses/utils";
import { FILTER_OPTIONS } from "@config/constants/constant";

export const processPickupsFilter = async (filter: FilterQuery<IPickup>, user: reqUser, forCounts?: boolean) => {
  let duplicate_filter = { ...filter };
  if (filter.keyword) {
    filter.keyword = escapeRegex(filter.keyword);
    const regex = new RegExp(filter.keyword, "i");
    duplicate_filter["$or"] = [
      { _id: regex },
      { "target.city": regex },
      { "target.phone": regex },
      { "client._id": regex },
      { "client.brand.name": regex },
      { "products.product.name": regex },
      { "products.product._id": regex },
      { "deliverer._id": regex },
    ];
    delete duplicate_filter.keyword;
  }

  if (filter.date) {
    const date = getDateFromWords(filter.date);
    if (date) {
      duplicate_filter[`timestamps.${getTimestampKey("pickups", filter.status as string)}`] = { $gte: date };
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
  if (filter.status === "postponed") {
    // @ts-ignore
    duplicate_filter.status = { $in: ["pending", "in progress"] };
    const now = new Date();
    const nextDay = new Date().setFullYear(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const tomorrow = new Date(nextDay).setHours(0, 0, 0);

    duplicate_filter["desired_date"] = { $gte: new Date(tomorrow) };
  }

  if (filter.status === "pending") {
    const now = new Date();
    const nextDay = new Date().setFullYear(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const tomorrow = new Date(nextDay).setHours(0, 0, 0);

    duplicate_filter["desired_date"] = { $not: { $gte: new Date(tomorrow) } };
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

  if (isID("pi", filter.keyword)) {
    duplicate_filter = { _id: filter.keyword };
    if (user.role !== "client") return duplicate_filter;
  }

  if (isPhone(filter.keyword)) {
    duplicate_filter = { "target.phone": filter.keyword };
    if (user.role !== "client") return duplicate_filter;
  }

  if (filter.deliverer) {
    // @ts-ignore
    if (filter.deliverer === "none") {
      duplicate_filter["deliverer"] = { $exists: false };
    } else {
      delete duplicate_filter.deliverer;
      duplicate_filter["deliverer._id"] = filter.deliverer;
    }
  }

  if (filter.warehouse) {
    // @ts-ignore
    if (filter.warehouse === "none") {
      const all_cities: string[] = [];

      duplicate_filter["to_city"] = { $nin: all_cities };
      delete duplicate_filter.warehouse;
    } else {
      const working_cities = await getWarehouseCities(filter.warehouse as string);

      if (duplicate_filter["$or"]) {
        duplicate_filter["$or"] = duplicate_filter["$or"].map(filt => {
          filt["$or"] = [{ "warehouse._id": { $ne: filter.warehouse } }, { "target.city": { $nin: working_cities } }];
          return filt;
        });
      } else {
        duplicate_filter["$or"] = [{ "warehouse._id": { $ne: filter.warehouse } }, { "target.city": { $nin: working_cities } }];
      }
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

  if (filter.action === FILTER_OPTIONS.ACTION_FILTER.AWAITING_CLIENT_MESSAGE) {
    duplicate_filter["messages.0"] = { $exists: true };
    duplicate_filter["$expr"] = {
      $and: [
        {
          $let: {
            vars: {
              lastElement: {
                $arrayElemAt: ["$messages", { $subtract: [{ $size: "$messages" }, 1] }],
              },
            },
            in: {
              $and: [
                { $eq: ["$$lastElement.user.role", "client"] },
                { $eq: [{ $ifNull: ["$$lastElement.markAsDone", false] }, false] },
              ],
            },
          },
        },
        user._id,
      ],
    };
  }
  delete duplicate_filter.action;
  if ([FILTER_OPTIONS.THUMBS.UP, FILTER_OPTIONS.THUMBS.DOWN].includes(filter.thumbs)) {
    duplicate_filter["messages.0"] = { $exists: true };
    duplicate_filter["messages"] = {
      $elemMatch: { thumbs: filter.thumbs },
    };
  }
  delete duplicate_filter.thumbs;
  if (filter.pickupRating && filter.pickupRating != "all") {
    duplicate_filter["rating.pickup"] = filter.pickupRating;
  }
  delete duplicate_filter["pickupRating"];

  if (filter.supportRating && filter.supportRating != "all") {
    duplicate_filter["rating.support"] = filter.supportRating;
  }
  delete duplicate_filter["supportRating"];

  // support categories filter
  if (filter.supportCategory && filter.supportCategory != "all") {
    duplicate_filter["support_requests"] = {
      $elemMatch: {
        category: filter.supportCategory,
      },
    };

    if (filter.supportSubCategory) {
      (duplicate_filter["support_requests"].$elemMatch as { category: string; sub_category?: string }).sub_category =
        filter.supportSubCategory;
    }
  }

  delete duplicate_filter["supportCategory"];
  delete duplicate_filter["supportSubCategory"];

  return getUserPickupFilters(user, duplicate_filter);
};
export const processRawPickups = async (pickups: Array<IPickup | LeanDocument<IPickup>>, user: reqUser) => {
  const processed = [];

  for (const pickup of pickups) {
    processed.push({
      ...pickup,
      status: pickup.deleted ? "deleted" : pickup.status,
      pinned: pickup.pinners?.find(pinner => pinner.user_id === user._id),
      pinners: undefined,
    });
  }

  return processed;
};
