import { FilterQuery, connection } from "mongoose";
import { IOrder } from "@config/linked/types/order";
import { reqUser } from "@config/linked/types/request";
import ClientError from "@config/linked/errors/ClientError";
import { processOrdersFilter } from "../../../main/orders/utils/processing";
import { processPickupsFilter } from "../../../main/pickups/utils/processing";

export const getDelivererCounts = async (model: string, filter: any, user: reqUser) => {
  if (!["deliverer", "warehouse"].includes(user.role)) {
    throw new ClientError(`route not for role: ${user.role}`);
  }

  if (!["orders", "pickups"].includes(model)) {
    throw new ClientError(`model ${model} not appropriate`);
  }

  delete filter["deliverer"];
  delete filter["deliverer._id"];

  const duplicate_filter: any = await (async () => {
    if (model === "orders") return await processOrdersFilter(filter, user);
    if (model === "pickups") {
      return { type: "paid", ...(await processPickupsFilter(filter, user)) };
    }
  })();

  const documents = await connection
    .collection(model)
    .find(duplicate_filter, { projection: { deliverer: 1 } })
    .toArray();

  return documents.reduce((counts, document) => {
    const key = !document.deliverer ? "none" : document.deliverer._id;
    counts[key] ??= 0;
    counts[key] += 1;
    return counts;
  }, {});
};
