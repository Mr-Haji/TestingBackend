import { getUserOrderFilters } from "@config/utils/filters";
import { escapeRegex, getDateFromWords, getTimestampKey, isID } from "@config/utils/misc";
import { IOrder } from "@defs/order";
import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument, QueryOptions } from "mongoose";
import { getWarehouseCities } from "@modulesB/input_warehouses/utils";
import { FILTER_OPTIONS } from "@config/constants/constant";
import { getWarehouseByUserIds } from "@modulesA/purges/utils";

export const processOrdersFilter = async (filter: FilterQuery<IOrder>, user: reqUser, forCounts?: boolean) => {
  let duplicate_filter = { ...filter };
  duplicate_filter.date_type = duplicate_filter.date_type ?? "updated";
  if (filter.date) {
    const date = getDateFromWords(filter.date);
    if (date) {
      duplicate_filter[`timestamps.${getTimestampKey("orders", filter.status as string)}`] = { $gte: date };
    }
    delete duplicate_filter.date;
  }

  if (filter.from_date) {
    duplicate_filter[`timestamps.${duplicate_filter.date_type}`] = { $gte: new Date(+filter.from_date) };
    delete duplicate_filter.from_date;
  }

  if (filter.to_date) {
    duplicate_filter[`timestamps.${duplicate_filter.date_type}`] ??= {};
    duplicate_filter[`timestamps.${duplicate_filter.date_type}`].$lte = new Date(+filter.to_date);
    delete duplicate_filter.to_date;
  }
  delete duplicate_filter.date_type;
  // @ts-ignore
  if (filter.status === "refused") {
    duplicate_filter.refused = true;
    delete duplicate_filter.status;
  }

  if (filter.status === "cancelled") {
    duplicate_filter.refused = { $ne: true };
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
    // @ts-ignore
    if (!forCounts && !filter.needToReturn && filter.status !== "returned-pending") {
      duplicate_filter["deleted"] = { $ne: true };
    }
  }
  // @ts-ignore
  if (filter.status === "returned-changed") {
    delete duplicate_filter["status"];
    // @ts-ignore
    duplicate_filter["status"] = { $in: ["cancelled"] };
    duplicate_filter["tracked_items"] = { $elemMatch: { newOrder: { $exists: true } } };
  }
  // @ts-ignore
  if (filter.status === "returned-fully") {
    delete duplicate_filter["status"];
    // @ts-ignore
    duplicate_filter["status"] = { $in: ["cancelled"] };
    duplicate_filter["tracked_items"] = { $elemMatch: { status: "returned", newOrder: { $exists: false } } };
  }
  // @ts-ignore
  if (filter.status === "returned-warehouse") {
    delete duplicate_filter["status"];
    // @ts-ignore
    duplicate_filter["status"] = { $in: ["cancelled"] };
    duplicate_filter["tracked_items"] = { $elemMatch: { status: "available", isHome: true, newOrder: { $exists: false } } };
  }

  // @ts-ignore
  if (filter.status === "returned-started") {
    delete duplicate_filter["status"];
    // @ts-ignore
    duplicate_filter["status"] = { $in: ["cancelled"] };
    duplicate_filter["tracked_items"] = {
      $elemMatch: { status: "undergoing transfer", isHome: false, newOrder: { $exists: false } },
    };
  }

  // @ts-ignore
  if (filter.status === "returned-pending") {
    delete duplicate_filter["status"];
    // @ts-ignore
    duplicate_filter["$or"] = [
      {
        "status": { $in: ["cancelled", "draft"] },
        "tracked_items": { $elemMatch: { status: "available", isHome: false, newOrder: { $exists: false } } }
      },
      {
        "status": "fulfilled",
        "replacing_order": { $exists: true }
      }
    ];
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

  if (filter.keyword) {
    filter.keyword = escapeRegex(filter.keyword);
    delete duplicate_filter.keyword;

    if (isID("or", filter.keyword)) {
      duplicate_filter = { _id: filter.keyword };
      if (user.role !== "client") return duplicate_filter;
      //
    } else if (/^\d+$/.test(filter.keyword)) {
      duplicate_filter = { "target.phone": filter.keyword };
      if (user.role !== "client") return duplicate_filter;
      //
    } else {
      const regex = new RegExp(filter.keyword, "i");
      duplicate_filter["$or"] = [
        { "target.name": regex },
        { "target.city": regex },
        { "client.brand.name": regex },
        { "target.address": regex },
        { "products.product.name": regex },
      ];
    }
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

  // will replace with .expected_warehouse once streamlined
  // if (filter.warehouse) {
  //   if (filter.warehouse === "none") {
  //     const all_cities: string[] = [];
  //     duplicate_filter["target.city"] = { $nin: all_cities };
  //     delete duplicate_filter.warehouse;
  //   } else {
  //     const working_cities = await getWarehouseCities(filter.warehouse);
  //     duplicate_filter["target.city"] = { $in: working_cities };
  //     delete duplicate_filter.warehouse;
  //   }
  // }

  if (user.role === "followup" && user.followup.options.warehouses && user.followup.options.warehouses.length) {
    const warehouseIds = await getWarehouseByUserIds(user.followup.options.warehouses);
    duplicate_filter["warehouse._id"] = { $in: warehouseIds };
  }

  if (filter.warehouse) {
    // @ts-ignore
    if (filter.warehouse === "none") {
      delete duplicate_filter.warehouse;
    } else {
      duplicate_filter["warehouse._id"] = filter.warehouse;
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

  if (filter.ids) {
    duplicate_filter._id = { $in: filter.ids.split(",") };
    delete duplicate_filter.ids;
  }

  if (filter.action === FILTER_OPTIONS.ACTION_FILTER.AWAITING_CLIENT_MESSAGE) {
    duplicate_filter["messages.0"] = { $exists: true };
    duplicate_filter["status"] = { $in: ["awaiting pickup", "in progress", "pending", "problem", "draft", "cancelled", "awaiting transfer"] as any };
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
                {
                  $cond: [
                    { $eq: [{ $size: "$messages" }, 1] },
                    {
                      $gte: [
                        { $abs: { $subtract: ["$$lastElement.timestamps.created", "$timestamps.last_client_message"] } },
                        1000,
                      ],
                    },
                    true,
                  ],
                },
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

  //order rating filter
  if (filter.orderRating && filter.orderRating != "all") {
    duplicate_filter["rating.order"] = filter.orderRating;
  }

  delete duplicate_filter["orderRating"];

  //support rating filter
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

  // issues filter
  if (filter.orderIssue) {
    if (filter.orderIssue === "awaiting-pickup-order") {
      duplicate_filter["status"] = "awaiting pickup";
      duplicate_filter["events"] = {
        $elemMatch: {
          en: {
            $regex: "\\b(awaiting transfer|pending)\\b",
            $options: "i",
          },
        },
      };
    }

    if (filter.orderIssue === "transfer-order") {
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
      duplicate_filter["status"] = "awaiting transfer";
      duplicate_filter["timestamps.awaiting_transfer"] = { $exists: true, $lt: twoDaysAgo };
    }

    if (filter.orderIssue === "draft-order") {
      duplicate_filter["status"] = "draft";
      duplicate_filter["events"] = {
        $elemMatch: {
          en: {
            $regex: "\\b(tainted|Transfer Cancelled)\\b",
            $options: "i",
          },
        },
      };
    }
    delete duplicate_filter["orderIssue"];
  }

  if (filter.needToReturn) {
    duplicate_filter.locked_items = true;
    duplicate_filter.items_returned = { $ne: true };
    const returnFilterArray: any = [{ refused: true }, { deleted: true }, { status: { $in: ["draft", "cancelled"] } }];

    if (duplicate_filter["$or"]?.length) {
      duplicate_filter["$or"].concat(returnFilterArray);
    } else {
      duplicate_filter["$or"] = returnFilterArray;
    }
    delete duplicate_filter["needToReturn"];
    // @ts-ignore
  } else if (user.role == "warehouse" && filter.status !== "returned-pending" && !forCounts) {
    duplicate_filter["$nor"] = duplicate_filter["$nor"] ?? [];
    duplicate_filter["$nor"].push({ status: "draft" });
  }

  return getUserOrderFilters(user, duplicate_filter);
};
export const processRawOrders = async (orders: Array<IOrder | LeanDocument<IOrder>>, user: reqUser) => {
  const processed = [];

  for (const order of orders) {
    // if (["pending", "in progress"].includes(order.status) && isPostponed(order.desired_date)) {
    //   // @ts-ignore
    //   order.status = "postponed";
    //   processed.push(order);
    //   continue;
    // }

    // if (
    //   ["cancelled"].includes(order.status) &&
    //   order.tracked_items &&
    //   order.tracked_items.some((item: any) => item.status === "available" && !item.isHome && !item.newOrder)
    // ) {
    //   // @ts-ignore
    //   order.status = "returned-pending";
    //   processed.push(order);
    //   continue;
    // }

    if (["cancelled"].includes(order.status) && order.tracked_items && order.tracked_items.some((item: any) => !!item.newOrder)) {
      // @ts-ignore
      order.status = "returned-fully";
      processed.push(order);
      continue;
    }

    if (
      ["cancelled"].includes(order.status) &&
      order.tracked_items &&
      order.tracked_items.some((item: any) => item.status === "returned" && !item.newOrder)
    ) {
      // @ts-ignore
      order.status = "returned-fully";
      processed.push(order);
      continue;
    }

    if (
      ["cancelled"].includes(order.status) &&
      order.tracked_items &&
      order.tracked_items.some((item: any) => item.status === "available" && item.isHome && !item.newOrder)
    ) {
      // @ts-ignore
      order.status = "returned-warehouse";
      processed.push(order);
      continue;
    }

    if (
      ["cancelled"].includes(order.status) &&
      order.tracked_items &&
      order.tracked_items.some((item: any) => item.status === "undergoing transfer" && !item.isHome && !item.newOrder)
    ) {
      // @ts-ignore
      order.status = "returned-started";
      processed.push(order);
      continue;
    }

    if (order.refused) {
      // @ts-ignore
      order.status = "refused";
      processed.push(order);
      continue;
    }

    if (order.deleted) {
      // @ts-ignore
      order.status = "deleted";
      processed.push(order);
      continue;
    }

    processed.push({
      ...order,
      status: order.deleted ? "deleted" : order.refused ? "refused" : order.status,
      pinned: order.pinners?.find(pinner => pinner.user_id === user._id),
      pinners: undefined,
    });
  }

  return processed;
};

export const processOrderOptions = async (options: QueryOptions, user: reqUser) => {
  // projection -warehouse for client, -deliverer for client
  return options;
};

const isPostponed = (date?: Date | string) => {
  if (!date) return;
  const desired = Date.parse(date as any);
  if (isNaN(desired)) return false;

  const now = new Date();
  const nextDay = new Date().setFullYear(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const tomorrow = new Date(nextDay).setHours(0, 0, 0);
  return desired > tomorrow;

  // const now = Date.now();
  // const msInDay = 1000 * 60 * 60 * 24;
  // const msDifference = desired - now;

  // const daysDifference = msDifference / msInDay;

  // if (daysDifference < 0) return false;

  return true;
};
