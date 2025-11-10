import { getUserCyclesFilters } from "@config/utils/filters";
import { escapeRegex, getDateFromWords, getTimestampKey } from "@config/utils/misc";
import { ICycle } from "@defs/cycle";
import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument } from "mongoose";

export const processCyclesFilter = (filter: FilterQuery<ICycle>, user: reqUser, forCounts?: boolean) => {
  let duplicate_filter = { ...filter };

  if (filter.keyword) {
    const regex = new RegExp(escapeRegex(filter.keyword), "i");
    duplicate_filter["$or"] = [
      { _id: regex },
      { "to.client.brand.name": regex },
      { "to.client.bank.number": regex },
      { "from.warehouse.name": regex },
      { "to.client._id": regex },
      { "to.warehouse._id": regex },
      { "from.warehouse._id": regex },
      { "from.deliverer._id": regex },
    ];
    delete duplicate_filter.keyword;
  }

  if (filter.date) {
    const date = getDateFromWords(filter.date);
    if (date) {
      duplicate_filter[`timestamps.${getTimestampKey("cycles", filter.status as string)}`] = { $gte: date };
    }
    delete duplicate_filter.date;
  }


  if (filter.deliverer) {
    duplicate_filter["from.deliverer._id"] = filter.deliverer;
    delete duplicate_filter.deliverer;
  }

  // if (filter.from_date) {
  //   const date = new Date(+filter.from_date);
  //   if (date.toString() !== "Invalid Date") {
  //     duplicate_filter[`timestamps.${getTimestampKey("cycles", (filter.status as string) || "active")}`] ??= {};
  //     duplicate_filter[`timestamps.${getTimestampKey("cycles", (filter.status as string) || "active")}`]["$gte"] = date;
  //   }
  //   delete duplicate_filter.from_date;
  // }

  // if (filter.to_date) {
  //   const date = new Date(+filter.to_date);
  //   if (date.toString() !== "Invalid Date") {
  //     if (filter.status) {
  //       duplicate_filter[`timestamps.${getTimestampKey("cycles", filter.status as string)}`] ??= {};
  //       duplicate_filter[`timestamps.${getTimestampKey("cycles", filter.status as string)}`]["$lt"] = date;
  //     }
  //   }
  //   delete duplicate_filter.to_date;
  // }

  if (filter.from_date || filter.to_date) {
    const date_filter = getDateFilters({ from: filter.from_date, to: filter.to_date }, filter.status as string);
    delete duplicate_filter.from_date;
    delete duplicate_filter.to_date;
    // @ts-ignore
    duplicate_filter = { ...duplicate_filter, ...date_filter };
  }

  // @ts-ignore
  if (filter.status === "active-low") {
    duplicate_filter["status"] = "active";
    duplicate_filter["total"] = { $lt: 100 };
  }

  // @ts-ignore
  if (filter.status === "active-ready") {
    duplicate_filter["status"] = "active";
    duplicate_filter["total"] = { $gte: 100 };
  }

  // @ts-ignore
  if (filter.status === "paid-unjustified") {
    duplicate_filter["status"] = "paid";
    duplicate_filter["payment_info"] = { $exists: false };
  }

  // @ts-ignore
  if (filter.status === "paid-justified") {
    duplicate_filter["status"] = "paid";
    duplicate_filter["payment_info"] = { $exists: true };
  }

  return getUserCyclesFilters(user, duplicate_filter);
};

export const processRawCycles = (cycles: Array<ICycle | LeanDocument<ICycle>>, user: reqUser) => {
  const processed = [];

  for (const cycle of cycles) {
    processed.push({ ...cycle, payments: cycle.payments?.filter(payment => !["draft", "cancelled"].includes(payment.status)) });
  }

  return processed;
};

function getDateFilters({ from, to }: { from: string; to: string }, status?: string): FilterQuery<ICycle> {
  let from_date: Date | undefined = new Date(+from);
  let to_date: Date | undefined = new Date(+to);
  if (from_date.toString() === "Invalid Date") from_date = undefined;
  if (to_date.toString() === "Invalid Date") to_date = undefined;

  if (!from_date && !to_date) return {};

  const date_filter: { $gt?: Date; $gte?: Date; $lt?: Date; $lte?: Date } = {};

  if (from_date) date_filter["$gte"] = from_date;
  if (to_date) date_filter["$lt"] = to_date;

  if (status) {
    return { [`timestamps.${getTimestampKey("cycles", status)}`]: date_filter };
  } else {
    return {
      $or: [
        { status: "active", "timestamps.started": date_filter },
        { status: "paid", "timestamps.paid": date_filter },
      ],
    };
  }
}
