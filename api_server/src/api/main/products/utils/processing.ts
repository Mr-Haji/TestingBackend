import { IProduct, productSchema } from "@defs/product";
import { reqUser } from "@defs/request";
import Item from "@models/Item";
import { FilterQuery, LeanDocument, connection } from "mongoose";
import { escapeRegex } from "@config/utils/misc";
import { IItem } from "@defs/item";

export const processProductsFilter = async (filter: FilterQuery<IProduct>, user: reqUser) => {
  let duplicate_filter = { ...filter };

  duplicate_filter.deleted = { $ne: true };

  if (filter.keyword) {
    const regex = new RegExp(escapeRegex(filter.keyword), "i");
    duplicate_filter["$or"] = [{ _id: regex }, { name: regex }, { "client._id": regex }, { "client.brand.name": regex }];
    delete duplicate_filter.keyword;
  }

  switch (user.role) {
    case "client":
      duplicate_filter["client._id"] = user.client._id;
      break;
    case "warehouse": {
      let product_ids = await connection.collection("items").distinct("product._id", { "warehouse._id": user.warehouse._id });
      duplicate_filter["_id"] = { $in: product_ids };
      break;
    }
    case "deliverer": {
      let product_ids = await connection.collection("items").distinct("product._id", { "deliverer._id": user._id });
      duplicate_filter["_id"] = { $in: product_ids };
      break;
    }
    case "followup": {
      const item_filter = {} as FilterQuery<IItem>;

      if (user.followup.options.warehouses && user.followup.options.warehouses.length > 0) {
        item_filter["warehouse.user._id"] = { $in: user.followup.options.warehouses };
      }

      let product_ids = await connection.collection("items").distinct("product._id", item_filter);
      duplicate_filter["_id"] = { $in: product_ids };

      break;
    }
    default:
      break;
  }

  // if locked_items only send only products with items
  if (user.role === "client" && user.client.lock_items) {
    const productIds: string[] = await Item.distinct("product._id", {
      "client._id": user.client._id,
      // @ts-ignore
      status: { $nin: ["delivered", "missing", "returned", "awaiting pickup"] },
    }).lean();

    duplicate_filter._id = { $in: productIds };
  }

  return duplicate_filter;
};

export const processRawProducts = async (products: Array<IProduct | LeanDocument<IProduct>>, user: reqUser) => {
  const processed = [];

  if (user.role === "client") {
    for (const product of products) {
      processed.push({
        ...product,
        // @ts-ignore
        items: await Item.find(
          { "product._id": product._id, status: { $nin: ["delivered", "returned"] } },
          "status reserved_order._id reserved_transfer._id warehouse.city "
        ).lean(),
      });
    }
  } else if (user.role === "warehouse") {
    for (const product of products) {
      // @ts-ignore
      const items = await Item.find(
        {
          "product._id": product._id,
          status: { $nin: ["awaiting pickup", "returned", "delivered"] },
          "warehouse._id": user.warehouse._id,
        },
        "status reserved_order._id reserved_transfer._id"
      ).lean();
      if (items.length === 0) continue;
      processed.push({
        ...product,
        items,
      });
    }
  } else if (user.role === "deliverer") {
    for (const product of products) {
      processed.push({
        ...product,
        // @ts-ignore
        items: await Item.find(
          { "product._id": product._id, status: { $nin: ["returned", "delivered"] }, "deliverer._id": user._id },
          "status reserved_order._id reserved_transfer._id"
        ).lean(),
      });
    }
  }
  else {
    processed.push(...products);
  }

  return processed;
};
