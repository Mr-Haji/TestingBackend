import { reqUser } from "@defs/request";
import { processOrdersFilter } from "@modulesA/orders/utils/processing";
import { connection } from "mongoose";
import { FILTER_OPTIONS } from "@config/constants/constant";
import { IMessage } from "@defs/message";
import { processPickupsFilter } from "@modulesA/pickups/utils/processing";
import { processTicketFilter } from "@modulesA/tickets/utils/processing";

export const getThumbsCounts = async (model: string, filter: any, user: reqUser) => {
    if (!["admin", "followup", "commercial"].includes(user.role)) {
        filter["deleted"] = { $ne: true };
    }

    if (model == "orders") filter = await processOrdersFilter(filter, user, true);
    if (model === "pickups") filter = await processPickupsFilter(filter, user);
    if (model === "tickets") filter = await processTicketFilter(filter, user);

    const orders = await connection
        .collection(model)
        .find(filter, { projection: { _id: 1, messages: 1, deleted: 1 } })
        .toArray();

    const counts: any = {
        [FILTER_OPTIONS.THUMBS.UP]: 0,
        [FILTER_OPTIONS.THUMBS.DOWN]: 0
    }

    orders.forEach(order => {
        const isMessageUp = order.messages.some((message: IMessage) => message.thumbs == FILTER_OPTIONS.THUMBS.UP);
        if (isMessageUp) counts[FILTER_OPTIONS.THUMBS.UP] += 1;
        const isMessageDown = order.messages.some((message: IMessage) => message.thumbs == FILTER_OPTIONS.THUMBS.DOWN);
        if (isMessageDown) counts[FILTER_OPTIONS.THUMBS.DOWN] += 1;
    });
    return counts;
};
