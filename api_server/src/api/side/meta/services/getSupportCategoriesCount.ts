import { reqUser } from "@defs/request";
import { processOrdersFilter } from "@modulesA/orders/utils/processing";
import { processPickupsFilter } from "@modulesA/pickups/utils/processing";
import { processPurgesFilter } from "@modulesA/purges/utils/processing";
import { processTicketFilter } from "@modulesA/tickets/utils/processing";
import { connection } from "mongoose";


export const getSupportCategoryCounts = async (model: string, filter: any, user: reqUser, category?: string) => {
    if (!["admin", "followup", "commercial"].includes(user.role)) {
        filter["deleted"] = { $ne: true };
    }
    const supportCategoryFilterValue = filter.supportCategory;
    if (model == "orders") filter = await processOrdersFilter(filter, user, true);
    if (model === "pickups") filter = await processPickupsFilter(filter, user);
    if (model === "tickets") filter = await processTicketFilter(filter, user);
    if (model === "purges") filter = await processPurgesFilter(filter, user);
    
    const orders = await connection
        .collection(model)
        .find(filter, { projection: { _id: 1, support_requests: 1, deleted: 1 } })
        .toArray();

    return orders.reduce((counts, order) => {
        if (order.support_requests?.length) {

            // Counting for subcategories if any specific category is selected
            if (supportCategoryFilterValue) {
                const uniqueSubCategories = Array.from(new Set(order.support_requests.filter((item: any) => item.category === supportCategoryFilterValue && item.sub_category).map((request: any) =>
                    request.sub_category
                )));
                uniqueSubCategories.forEach((subCategory: any) => {
                    counts[subCategory] ??= 0;
                    counts[subCategory] += 1;
                });
            } else {
                const uniqueCategories = Array.from(new Set(order.support_requests.map((item: any) => item.category)));
                uniqueCategories.forEach((category: any) => {
                    counts[category] ??= 0;
                    counts[category] += 1;
                });
            }
        }
        return counts;
    }, {});
};

