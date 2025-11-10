import { connection } from "mongoose";
import { IStatistic } from "../../../../config/linked/types/statistics";

const COL_NAME = "statistics";

export const getStoredStatistics = async (key: string) => {
  const stats: IStatistic[] = await connection.db
    .collection(COL_NAME)
    .find({ "metadata.key": key }, { sort: { "timestamps.created": -1 }, limit: 1 })
    .toArray();
  return stats[0];
};

export const storeStatistics = async (statistics: IStatistic) => {
  return await connection.db.collection(COL_NAME).insertOne(statistics);
};

export const getStatisticsKey = (
  user_id: string,
  user_role: string,
  filters: Partial<{ start_date: Date; end_date: Date; client_id: string; warehouse_id: string; deliverer_id: string }>
) => {
  // const { start_date, end_date, client_id, warehouse_id, deliverer_id } = filters;

  const start_date = filters.start_date?.getTime() || "x";
  const end_date = filters.end_date?.getTime() || "x";
  const client_id = filters.client_id ?? "x";
  const warehouse_id = filters.warehouse_id ?? "x";
  const deliverer_id = filters.deliverer_id ?? "x";

  let user_key = ["admin", "followup", "commercial"].includes(user_role) ? "admin" : `${user_role}:${user_id}`;

  return [user_key, start_date, end_date, client_id, warehouse_id, deliverer_id].join("-");
};
