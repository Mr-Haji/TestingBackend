import { FilterQuery } from "mongoose";

export const processStatisticsFilter = (
  filter: FilterQuery<any>
): Partial<{
  start_date: Date;
  end_date: Date;
  fresh: boolean;
  previous: boolean;
  client_id: string;
  warehouse_id: string;
  deliverer_id: string;
}> => {
  let duplicate_filter: { [key: string]: any } = {};

  if (filter.start_date) {
    let num = Number(filter.start_date);
    let date: Date;
    if (isNaN(num)) date = new Date(filter.start_date);
    else date = new Date(num);

    if (date.toString() !== "Invalid Date") duplicate_filter["start_date"] = date;
    // else duplicate_filter["start_date"] = "2050";
  }
  if (filter.end_date) {
    let num = Number(filter.end_date);
    let date: Date;
    if (isNaN(num)) date = new Date(filter.end_date);
    else date = new Date(num);

    if (date.toString() !== "Invalid Date") duplicate_filter["end_date"] = date;
    // else duplicate_filter["end_date"] = "2050";
  }

  if (["true", 1, "1", true, "yes"].includes(filter.fresh)) duplicate_filter["fresh"] = true;
  if (["true", 1, "1", true, "yes"].includes(filter.previous)) duplicate_filter["previous"] = true;

  if (filter.client_id) duplicate_filter["client_id"] = filter.client_id;
  if (filter.warehouse_id) duplicate_filter["warehouse_id"] = filter.warehouse_id;
  if (filter.deliverer_id) duplicate_filter["deliverer_id"] = filter.deliverer_id;
  // if (["true", 1, "1", true, "yes"].includes(filter.warehouse)) duplicate_filter["warehouse"] = true;
  // if (["true", 1, "1", true, "yes"].includes(filter.deliverer)) duplicate_filter["deliverer"] = true;
  // if (["true", 1, "1", true, "yes"].includes(filter.client)) duplicate_filter["client"] = true;

  return duplicate_filter;
};

export function validDateOr(date: Date | null, alternative: Date) {
  if (!date) return alternative;
  if (`${date}` === "Invalid Date") return alternative;
  return date;
}
