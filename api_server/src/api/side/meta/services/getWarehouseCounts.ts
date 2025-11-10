import ClientError from "@config/linked/errors/ClientError";
import { reqUser } from "@defs/request";
import { processOrdersFilter } from "@modulesA/orders/utils/processing";
import { processPickupsFilter } from "@modulesA/pickups/utils/processing";
import { processProductsFilter } from "@modulesA/products/utils/processing";
import { processPurgesFilter } from "@modulesA/purges/utils/processing";
import { processTransfersFilter } from "@modulesA/transfers/utils/processing";
import { getWarehouses } from "@modulesB/input_warehouses/services/getWarehouses";
import { connection } from "mongoose";

export const getWarehouseCounts = async (model: string, filter: any, user: reqUser) => {
  if (user.role !== "followup") {
    throw new ClientError("route is for followup agent");
  }
  
  if (!["orders", "pickups", "transfers","products","purges"].includes(model)) {
    throw new ClientError(`model ${model} not appropriate`);
  }

  delete filter["warehouse"];
  delete filter["warehouse._id"];

  const duplicate_filter: any = await (async () => {
    if (model === "orders") return await processOrdersFilter(filter, user);
    if (model === "pickups") return await processPickupsFilter(filter, user);
    if (model === "transfers") return await processTransfersFilter(filter, user);
    if (model === "products") return await processProductsFilter(filter, user);
    if (model === "purges") return await processPurgesFilter(filter, user);
  })();

  const documents = await connection
    .collection(model)
    .find(duplicate_filter, { projection: { type: 1, warehouse: 1, "target.city": 1, to_city: 1 } })
    .toArray();
    
  const list_warehouses = await getWarehouses(
    {
      // $or: [
      //   { _id: { $in: documents.filter(doc => !!doc.warehouse).map(doc => doc.warehouse._id) } },
      //   { working_cities: { $in: documents.filter(doc => !!doc.target?.city).map(doc => doc.target.city) } },
      //   { working_cities: { $in: documents.filter(doc => !!doc.to_city).map(doc => doc.to_city) } },
      // ],
    },
    {},
    user
  );

  return documents.reduce((counts, document) => {
    const attachedWarehouseId = (() => {
      switch (model) {
        case "orders": {
          // const warehouse = list_warehouses.find(wh => wh.working_cities.includes(document.target.city));
          const warehouse = list_warehouses.find(
            wh => document.warehouse?._id === wh._id || (!document.warehouse && wh.working_cities.includes(document.target.city))
          );
          if (!warehouse) {
            // critical issue
            return "none";
          }
          return warehouse._id;
        }
        case "transfers": {
          // const warehouse = list_warehouses.find(wh => wh.working_cities.includes(document.to_city));
          const warehouse = list_warehouses.find(
            wh =>
              document.to_warehouse?._id === wh._id || (!document.to_warehouse && wh.working_cities.includes(document.to_city))
          );
          if (!warehouse) {
            // critical issue
            return "none";
          }
          return warehouse._id;
        }
        case "pickups": {
          if (document.type === "free") return document.warehouse._id;
          const warehouse = list_warehouses.find(
            wh => document?.warehouse._id === wh._id || (!document.warehouse && wh.working_cities.includes(document.target.city))
          );
          if (!warehouse) {
            // critical issue
            return "none";
          }
          return warehouse._id;
        }

        case "purges": {
          const warehouse = list_warehouses.find(
            wh => document.warehouse?._id === wh._id || (!document.warehouse && wh.working_cities.includes(document.warehouse.city))
          );
          if (!warehouse) {
            // critical issue
            return "none";
          }
          return warehouse._id;
        }
        
        default:
          throw new Error(`unexpected model: ${model}`);
      }
    })();
    counts[attachedWarehouseId] ??= 0;
    counts[attachedWarehouseId] += 1;
    return counts;
  }, {});
};
