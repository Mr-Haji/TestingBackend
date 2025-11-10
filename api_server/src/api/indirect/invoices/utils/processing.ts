import { escapeRegex, getDateFromWords, getTimestampKey } from "@config/utils/misc";
import { ICycle } from "@defs/cycle";
import { IPayment } from "@defs/payment";
import { reqUser } from "@defs/request";
import { FilterQuery, LeanDocument } from "mongoose";

export const processInvoicesFilter = (filter: FilterQuery<IPayment>, user: reqUser): FilterQuery<ICycle> => {
  let duplicate_filter: FilterQuery<ICycle> = { "payments.type": "other" };

  if (filter.status) {
    duplicate_filter["payments.status"] = filter.status;
  }

  if (filter.date) {
    const date = getDateFromWords(filter.date);
    if (date) {
      duplicate_filter[`payments.timestamps.${getTimestampKey("invoices", filter.status as string)}`] = { $gte: date };
    }
  }

  if (filter.keyword) {
    filter.keyword = escapeRegex(filter.keyword);
    const regex = new RegExp(filter.keyword, "i");
    duplicate_filter["$or"] = [
      { _id: regex },
      { "payments._id": regex },
      { "to.client._id": regex },
      { "payments.description": regex },
      { "to.client.brand.name": regex },
      { "to.warehouse._id": regex },
      { "from.warehouse._id": regex },
      { "to.warehouse.city": regex },
      { "from.warehouse.city": regex },
    ];
  }

  if (user.role === "client") {
    duplicate_filter["to.client._id"] = user.client._id;
  }

  if (user.role === "warehouse") {
    let preExistingArgs: { [key: string]: any } = {};
    if (duplicate_filter["$or"]) {
      preExistingArgs["$or"] = duplicate_filter["$or"];
    }
    duplicate_filter["$or"] = [
      { "from.warehouse._id": user.warehouse._id, ...preExistingArgs },
      { "payments.created_by._id": user._id, ...preExistingArgs },
    ];
  }

  return duplicate_filter as FilterQuery<ICycle>;
};

export const processRawInvoices = async (
  cycles: Array<ICycle | LeanDocument<ICycle>>,
  filter: FilterQuery<IPayment>,
  user: reqUser
): Promise<IPayment[]> => {
  const processed = [];

  for (const cycle of cycles) {
    processed.push(
      ...cycle.payments
        .filter(payment => {
          if (payment.type !== "other") return false;
          if (filter.status && payment.status !== filter.status) return false;
          if (filter.keyword) {
            const regex = new RegExp(escapeRegex(filter.keyword), "i");
            block: {
              if (regex.test(payment._id)) break block;
              if (regex.test(payment.description)) break block;
              if (regex.test(cycle._id)) break block;
              // @ts-ignore
              if (regex.test(cycle.to.client?._id)) break block;
              // @ts-ignore
              if (regex.test(cycle.to.client?.brand.name)) break block;
              // @ts-ignore
              if (regex.test(cycle.to.warehouse?._id)) break block;
              // @ts-ignore
              if (regex.test(cycle.from.warehouse?._id)) break block;
              // @ts-ignore
              if (regex.test(cycle.to.warehouse?.city)) break block;
              // @ts-ignore
              if (regex.test(cycle.from.warehouse?.city)) break block;
              return false;
            }
          }
          if (filter.date) {
            const date = getDateFromWords(filter.date);
            if (date) {
              const key = getTimestampKey("invoices", filter.status as string) as keyof IPayment["timestamps"];
              const time = payment.timestamps[key!]?.getTime();
              if (!time || time < date.getTime()) return false;
            }
          }

          if (user.role === "warehouse") {
            if (payment.created_by?._id !== user._id) {
              if (cycle.from.account !== "warehouse") return false;
              if (cycle.from.warehouse._id !== user.warehouse._id) return false;
            }
          }

          return true;
        })
        .map(payment => ({ ...payment, from: cycle.from, to: cycle.to }))
    );
  }

  return processed.sort((a, b) => b.timestamps.created.getTime() - a.timestamps.created.getTime());
};
