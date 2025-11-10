import { reqUser } from "@defs/request";
import { processOrdersFilter } from "@modulesA/orders/utils/processing";
import { processPickupsFilter } from "@modulesA/pickups/utils/processing";
import { processPurgesFilter } from "@modulesA/purges/utils/processing";
import { processTicketFilter } from "@modulesA/tickets/utils/processing";
import { connection } from "mongoose";

export const getRatingCounts = async (model: string, ratingType: string, filter: any, user: reqUser) => {
    if (!["admin", "followup", "commercial"].includes(user.role)) {
        filter["deleted"] = { $ne: true };
    }
    if (model == "orders") filter = await processOrdersFilter(filter, user, true);
    if (model === "pickups") filter = await processPickupsFilter(filter, user);
    if (model === "tickets") filter = await processTicketFilter(filter, user);
    if (model === "purges") filter = await processPurgesFilter(filter, user);

    const orders = await connection
        .collection(model)
        .find(filter, { projection: { _id: 1, rating: 1, deleted: 1 } })
        .toArray();

    ratingType = ratingType.replace("Rating", "");
    return orders.reduce((counts, order) => {
        if(order['rating'] && order['rating'][ratingType]){
            counts[order['rating'][ratingType]] ??= 0;
            counts[order['rating'][ratingType]] += 1;
        }
        return counts;
    }, {});
};