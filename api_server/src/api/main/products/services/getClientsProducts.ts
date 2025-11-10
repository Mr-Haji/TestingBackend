import { IItem } from "@defs/item";
import { IProduct } from "@defs/product";
import { reqUser } from "@defs/request";
import Product from "@models/Product";
import User from "@models/User";
import { FilterQuery, QueryOptions } from "mongoose";
import Item from "@models/Item";
import { IClientUser } from "@defs/user";

export const getClientsProducts = async (filter: FilterQuery<IProduct>, options: QueryOptions = {}, user: reqUser) => {

  let itemsFilter: FilterQuery<IItem> = (() => {
    if (user.role === "warehouse") {
      return {
        "warehouse._id": user.warehouse._id
      } as FilterQuery<IItem>;
    }

    if (user.role === "deliverer") {
      return { "deliverer._id": user._id, status: { $nin: ["returned", "delivered"] } } as FilterQuery<IItem>;
    }

    return {};
  })();

  const client_search = Object.keys(filter["$or"] ?? {}).includes("client._id");
  if (client_search) {
    itemsFilter["$or"] = filter["$or"];
  }

  //
  const sliceStart = options.skip;
  const sliceEnd = options.limit ? options.limit + (options.skip ?? 0) : undefined;

  const client_ids = (await Item.distinct("client._id", itemsFilter)).slice(sliceStart, sliceEnd);

  //------- Start: Filter products based on selected option for warehouse user ---------------///
  let filteredClientIds: any = null;
  let additionalQuery: FilterQuery<IItem> = {};
  
  if (user.role === "warehouse" || user.role === "followup") {

    if (filter.warehouse) {
      itemsFilter["warehouse._id"] = filter.warehouse;
    }

    if (filter.productStatus == "with-deliverer") {
      itemsFilter.status = "with deliverer";
    }

    if (filter.productStatus == "with-deliverer-5-days") {
      const fiveDaysAgo = new Date();
      fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
      itemsFilter.status = "with deliverer";
      additionalQuery = {
        $match: {
          "lastEvent.date": { $lt: fiveDaysAgo }
        }
      }
    }

    if (filter.productStatus == "undergoing-transfer") {
      itemsFilter.status = "undergoing transfer";
    }

    if (filter.productStatus == "undergoing-transfer-10-days") {
      const tenDaysAgo = new Date();
      tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
      itemsFilter.status = "undergoing transfer";
      additionalQuery = {
        $match: {
          "lastEvent.date": { $lt: tenDaysAgo }
        }
      }
    }

    if (filter.productStatus == "in-warehouse") {
      itemsFilter.status = "available";
    }

    if (filter.productStatus == "lost") {
      itemsFilter.status = "missing";
    }

    if (filter.productStatus == "locked-items-client") {
      filteredClientIds = (await User.find({ "isMainUser": true, "client._id": { $in: client_ids }, "client.lock_items": true }, { "client._id": 1 }));
      if (filteredClientIds.length) {
        (filteredClientIds = filteredClientIds.map((user: IClientUser) => user.client._id));
      } else {
        return [];
      }
    }

    if (filter.productStatus == "stock-client") {
      filteredClientIds = (await User.find({ "isMainUser": true, "client._id": { $in: client_ids }, "client.pack": { $regex: "stock", $options: "i" } }, { "client._id": 1 }));
      if (filteredClientIds.length) {
        (filteredClientIds = filteredClientIds.map((user: IClientUser) => user.client._id));
      } else {
        return [];
      }
    }

    if (filter.productStatus == "express-client") {
      filteredClientIds = (await User.find({ "isMainUser": true, "client._id": { $in: client_ids }, "client.pack": { $regex: "express", $options: "i" } }, { "client._id": 1 }));
      if (filteredClientIds.length) {
        (filteredClientIds = filteredClientIds.map((user: IClientUser) => user.client._id));
      } else {
        return [];
      }
    }

    if (filter.productStatus == "inactive-in-warehouse-between-1-2-month") {
      itemsFilter.status = "available";
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 2);
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() - 1);
      additionalQuery = {
        $match: {
          "lastEvent.date": {
            $gte: startDate,
            $lt: endDate
          }
        }
      }
    }

    if (filter.productStatus == "inactive-in-warehouse-between-2-3-month") {
      itemsFilter.status = "available";
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 3);
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() - 2);
      additionalQuery = {
        $match: {
          "lastEvent.date": {
            $gte: startDate,
            $lt: endDate
          }
        }
      }

    }

    if (filter.productStatus == "inactive-in-warehouse-between-3-10-month") {
      itemsFilter.status = "available";
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 10);
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() - 3);
      additionalQuery = {
        $match: {
          "lastEvent.date": {
            $gte: startDate,
            $lt: endDate
          }
        }
      }
    }


    if (filter.productStatus == "need-to-return") {
      //--- For the Main Warehouse user----
      if (user.warehouse && user.warehouse.main) {
        itemsFilter.status = "available";
        //Get locked client
        filteredClientIds = (await User.find({ "isMainUser": true, "client._id": { $in: client_ids }, "client.lock_items": true }, { "client._id": 1 }));
        if (filteredClientIds.length) {
          (filteredClientIds = filteredClientIds.map((user: IClientUser) => user.client._id));
        } else {
          return [];
        }
      } else {
        //--- For the other Warehouse user----
        // itemsFilter.status = "available";
        itemsFilter.reserved_order = { $exists: false };
        itemsFilter.reserved_transfer = { $exists: false };

        //If warehouse is not locked items then look for clients which has locked items
        // if (!user.warehouse.options.lock_items) {
        //   //Get locked client
        //   filteredClientIds = (await User.find({ "isMainUser": true, "client._id": { $in: client_ids }, "client.lock_items": true }, { "client._id": 1 }));
        //   if (filteredClientIds.length) {
        //     (filteredClientIds = filteredClientIds.map((user: IClientUser) => user.client._id));
        //   } else {
        //     return [];
        //   }
        // }
      }

      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
      additionalQuery = {
        $match: {
          "lastEvent.date": { $lt: threeDaysAgo },
        },
      };
    }

    if (filter.warehouseUser) {
      additionalQuery = {
        $match: {
          "lastEvent.user._id": {
            $in: [filter.warehouseUser],
          },
        },
      };
    }

    if (filter.inventoryScan && user.role === "warehouse") {
      const now = new Date();
      let startDate: Date | null = null;
      let endDate: Date | null = null;

      switch (filter.inventoryScan) {
        case "less_than_1_day":
          startDate = new Date(now);
          startDate.setDate(startDate.getDate() - 1);
          break;
        case "1_to_7_days":
          startDate = new Date(now);
          startDate.setDate(startDate.getDate() - 7);
          endDate = new Date(now);
          endDate.setDate(endDate.getDate() - 1);
          break;
        case "7_to_14_days":
          startDate = new Date(now);
          startDate.setDate(startDate.getDate() - 14);
          endDate = new Date(now);
          endDate.setDate(endDate.getDate() - 7);
          break;
        case "14_to_21_days":
          startDate = new Date(now);
          startDate.setDate(startDate.getDate() - 21);
          endDate = new Date(now);
          endDate.setDate(endDate.getDate() - 14);
          break;
        case "21_to_30_days":
          startDate = new Date(now);
          startDate.setDate(startDate.getDate() - 30);
          endDate = new Date(now);
          endDate.setDate(endDate.getDate() - 21);
          break;
        case "more_than_30_days":
          endDate = new Date(now);
          endDate.setDate(endDate.getDate() - 30);
          break;
      }

      const dateFilter: any = {};
      if (startDate) dateFilter.$gte = startDate;
      if (endDate) dateFilter.$lt = endDate;

      if (Object.keys(dateFilter).length > 0) {
        additionalQuery = {
          ...additionalQuery,
          $match: {
            ...(additionalQuery.$match || {}),
            "last_inventory_scan.timestamp": dateFilter,
          },
        };
      }
    }

    // This will be used for the all, and other options where specific status is not required in filter
    if (!itemsFilter.status) {
      (itemsFilter.status as any) = { $nin: ["awaiting pickup", "returned", "delivered"] };
    }
  }
  //------- End: Filter products based on selected option for warehouse user ---------------///

  const itemQuery: any = [
    { $match: { ...itemsFilter, ...(filteredClientIds && { "client._id": { $in: filteredClientIds } }) } },
    {
      $project: {
        status: 1,
        reserved_order: 1,
        reserved_transfer: 1,
        replacement_order: 1,
        product: 1,
        last_inventory_scan: 1,
        lastEvent: { $arrayElemAt: ["$events", -1] }, // This gets the last element of the events array
      },
    },
  ];

  if (additionalQuery.$match) {
    itemQuery.push(additionalQuery);
  }

  const items = (await Item.aggregate(itemQuery).exec()) as IItem[];

  const productQuery: any = {
    _id: filter._id,
  };

  if (filter["$or"] && filter["$or"].length) {
    productQuery["$or"] = filter["$or"];
  }

  const products = await Product.find(productQuery).lean();

  const groups: {
    [client_id: string]: {
      _id: string;
      client: IProduct["client"];
      products: Array<IProduct & { items: Array<IItem> }>;
    };
  } = {};

  for (const product of products) {
    groups[product.client._id] ??= { _id: product.client._id, client: product.client, products: [] };
    groups[product.client._id].products.push({ ...product, items: items.filter(it => it.product._id === product._id) });
  }

  return Object.values(groups)
    .map(group => group.products.filter(product => product.items.length > 0))
    .flat();
}

