import { reqUser } from "../../../../config/linked/types/request";
import { AdminStatistic, ClientStatistic, IStatistic, WarehouseStatistics } from "../../../../config/linked/types/statistics";
import { getStatisticsKey, getStoredStatistics, storeStatistics } from "../utils/store";
import { processStatisticsFilter } from "../utils/processing";
import { getAdminStatistics, getClientStatistics, getDelivererStatistics, getWarehouseStatistics } from "../utils";
import { nowPlusHours, statsDatePast } from "../utils/misc";
import { getClientPreviousStatistics } from "../utils/client";
import { getAdminPreviousStatistics } from "../utils/admin";

export const getDashboardStatistics = async (filter: any, user: reqUser, internalData?: { labels?: string[] }) => {
  const { fresh, previous, ...statFilters } = processStatisticsFilter(filter);

  if (user.role === "commercial" && !statFilters.client_id) {
    statFilters.client_id = "never";
  }

  if (user.role === "followup" && !statFilters.warehouse_id && !statFilters.deliverer_id && !statFilters.client_id) {
    statFilters.client_id = "never";
  }

  const key = getStatisticsKey(user._id, user.role, {
    ...statFilters,
    client_id: user.role === "client" ? user.client._id : statFilters.client_id,
  });

  if (!fresh) {
    const stored = await getStoredStatistics(key);
    if (stored) {
      console.log(`found stored stats for '${key}'`);
      if (stored.metadata.role === "client") {
        if (previous && !(stored as ClientStatistic).data.previous_counts) {
          const { previous_counts, previous_capitals } = await getClientPreviousStatistics(statFilters, user, 3);
          (stored as ClientStatistic).data.previous_counts = previous_counts;
          (stored as ClientStatistic).data.previous_capitals = previous_capitals;
        }
      }

      if (stored.metadata.role === "admin") {
        if (previous && !(stored as AdminStatistic).data.previous_counts) {
          const { previous_counts, previous_capitals, previous_times } = await getAdminPreviousStatistics(statFilters, user, 3);

          (stored as AdminStatistic).data.previous_counts = previous_counts;
          (stored as AdminStatistic).data.previous_capitals = previous_capitals;
          (stored as AdminStatistic).data.previous_times = previous_times;
        }
      }

      return stored.data;
    }
  }

  console.log(`new stats for '${key}'`);

  const statistics: IStatistic = await (async () => {
    const timestamps = {
      created: new Date(),
      expires_at: statsDatePast(statFilters.end_date) ? nowPlusHours(24 * 95) : nowPlusHours(6),
    };

    if (user.role === "client") {
      const metadata = {
        key,
        role: user.role,
        client_id: user.client._id,
        start_date: statFilters.start_date,
        end_date: statFilters.end_date,
        user_id: !user.isMainUser ? user._id : undefined,
        labels: internalData?.labels,
      };
      const data = await getClientStatistics(metadata);

      if (previous) {
        const { previous_counts, previous_capitals } = await getClientPreviousStatistics(statFilters, user, 3);
        data.previous_counts = previous_counts;
        data.previous_capitals = previous_capitals;
      }

      return {
        metadata,
        data,
        timestamps,
      };
    }

    if (["commercial", "followup", "admin"].includes(user.role)) {
      const metadata = {
        key,
        role: "admin" as "admin",
        start_date: statFilters.start_date,
        end_date: statFilters.end_date,
        client_id: statFilters.client_id,
        warehouse_id: statFilters.warehouse_id,
        deliverer_id: statFilters.deliverer_id,
        labels: internalData?.labels,
      };

      const data = await getAdminStatistics(metadata);

      if (previous) {
        const { previous_counts, previous_capitals, previous_times } = await getAdminPreviousStatistics(statFilters, user, 5);
        data.previous_counts = previous_counts;
        data.previous_capitals = previous_capitals;
        data.previous_times = previous_times;
      }

      // if (warehouse) {
      //   const { warehouse_counts, warehouse_times } = await getAdminWarehouseStatistics(filter);
      //   data.warehouse_counts = warehouse_counts;
      //   data.warehouse_times = warehouse_times;
      // }

      // if (deliverer) {
      //   const { deliverer_counts } = await getAdminDelivererStatistics(filter);
      //   data.deliverer_counts = deliverer_counts;
      // }

      // if (client) {
      //   const { client_counts } = await getAdminClientStatistics(filter);
      //   data.client_counts = client_counts;
      // }

      return {
        metadata,
        data,
        timestamps,
      };
    }

    // if (user.role === "warehouse") {
    //   const metadata = {
    //     key,
    //     role: user.role,
    //     warehouse_id: user.warehouse._id,
    //     start_date: statFilters.start_date,
    //     end_date: statFilters.end_date,
    //     deliverer_id: statFilters.deliverer_id,
    //     labels: internalData?.labels,
    //   };
    //   const data = await getWarehouseStatistics(metadata);

    //   // if (deliverer) {
    //   //   const { deliverer_counts } = await getWarehouseDelivererStatistics(filter, user.warehouse!._id);
    //   //   data.deliverer_counts = deliverer_counts;
    //   // }

    //   return {
    //     metadata,
    //     data,
    //     timestamps,
    //   };
    // }

    // if (user.role === "deliverer") {
    //   const metadata = {
    //     key,
    //     role: user.role,
    //     deliverer_id: user._id,
    //     start_date,
    //     end_date,
    //     labels: internalData?.labels,
    //   };
    //   const data = await getDelivererStatistics(metadata);

    //   return {
    //     metadata,
    //     data,
    //     timestamps,
    //   };
    // }

    throw new Error(`unexpected role ${user.role}`);
  })();

  await storeStatistics(statistics);

  return statistics.data;
};
