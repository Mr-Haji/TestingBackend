import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument } from "mongoose";
import { escapeRegex, getDateFromWords } from "@config/utils/misc";
import { ITicket } from "@defs/ticket";
import { getUserTicketFilters } from "@config/utils/filters";
import { FILTER_OPTIONS } from "@config/constants/constant";

export const processTicketFilter = async (filter: FilterQuery<ITicket>, user: reqUser) => {
  let duplicate_filter = { ...filter };

  if (filter.date) {
    const date = getDateFromWords(filter.date);
    if (date) {
      duplicate_filter["timestamps.created"] = { $gte: date };
    }
    delete duplicate_filter.date;
  }

  if (filter.keyword) {
    filter.keyword = escapeRegex(filter.keyword);
    const regex = new RegExp(filter.keyword, "i");
    duplicate_filter["$or"] = [
      { _id: regex },
      { title: regex },
      { "client._id": regex },
      { "client.brand.name": regex },
      { "followup._id": regex },
      { "followup.name": regex },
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
    duplicate_filter["messages.0"] = { "$exists": true };
    duplicate_filter["$expr"] = {
      $and: [
        {
          $let: {
            vars: {
              lastElement: {
                $arrayElemAt: ["$messages", { $subtract: [{ $size: "$messages" }, 1] }]
              }
            },
            in: {
              $and: [
                { $eq: ["$$lastElement.user.role", "client"] },
                { $eq: [{ $ifNull: ["$$lastElement.markAsDone", false] }, false] }
              ]
            }
          }
        },
        user._id
      ]
    }
  }
  delete duplicate_filter.action;

  if ([FILTER_OPTIONS.THUMBS.UP, FILTER_OPTIONS.THUMBS.DOWN].includes(filter.thumbs)) {
    duplicate_filter["messages.0"] = { "$exists": true };
    duplicate_filter["messages"] = {
      $elemMatch: { "thumbs": filter.thumbs }
    }
  }

  delete duplicate_filter.thumbs;

  if (filter.supportRating && filter.supportRating != "all") {
    duplicate_filter["rating.support"] = filter.supportRating;
  }
  delete duplicate_filter['supportRating'];

  // support categories filter
  if (filter.supportCategory && filter.supportCategory != "all") {
    duplicate_filter["support_requests"] = {
      $elemMatch: {
        category: filter.supportCategory,
      }
    }

    if (filter.supportSubCategory) {
      ((duplicate_filter["support_requests"].$elemMatch as { category: string; sub_category?: string }).sub_category = filter.supportSubCategory);
    }

  }

  delete duplicate_filter['supportCategory'];
  delete duplicate_filter['supportSubCategory'];
  

  return getUserTicketFilters(user, duplicate_filter);
};

export const processRawTickets = async (tickets: Array<ITicket | LeanDocument<ITicket>>, user: reqUser) => {
  const processed = [];

  for (const ticket of tickets) {
    processed.push(ticket);
  }

  return processed;
};
