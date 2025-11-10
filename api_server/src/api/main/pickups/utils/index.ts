import ClientError from "@linked/errors/ClientError";
import User from "@models/User";
import Item from "@models/Item";
import { ListItem, ListProduct } from "@defs/utils";
import { IItem } from "@defs/item";
import { ClientSession } from "mongoose";
import { IPickup } from "@defs/pickup";
import Pickup from "@models/Pickup";
import { StringSchema } from "joi";
import Order from "@models/Order";
import { createEvent, getCityWarehouses, getListDeliverer } from "@config/utils/misc";
import { RequestHandler } from "express";
import { reqUser } from "@defs/request";
import { addItems } from "@modulesA/items/services/addItems";
import Product from "@models/Product";
import { getFmtTimeline } from "@config/linked/utils";
import PromptError from "../../../../config/linked/errors/PromptError";
import { Client } from "onesignal-node";

export const validatePickupCity = async (city_name: string) => {
  const hasPickupWarehouse = await User.exists({
    role: "warehouse",
    "warehouse.working_cities": city_name,
    $or: [{ "warehouse.options.pickups": true }, { "warehouse.main": true }],
  });
  if (hasPickupWarehouse) return;
  throw new ClientError(
    `Cannot request pickup from city ${city_name}`,
    `Impossible de demander un ramassage à partir de la ville ${city_name}`
  );
};

export const validateFreePickupItems = async (
  item_ids: string[],
  client_id: string,
  session?: ClientSession
): Promise<IItem[]> => {
  let itemsNotExisting = [...item_ids];
  const items = await Item.find({ _id: { $in: item_ids } }, null, { session }).lean();

  for (let item of items) {
    if (item.status !== "awaiting pickup") {
      throw new ClientError(
        `Item ${item._id} cannot be pickup up while it is ${item.status}`,
        `L'article ${item._id} ne peut pas être ramassé car il est ${item.status}`
      );
    }
    if (item.client._id !== client_id) {
      throw new ClientError(
        `Item ${item._id} belongs to a different client`,
        `L'article ${item._id} appartient à un autre client`
      );
    }
    itemsNotExisting = itemsNotExisting.filter(id => id !== item._id);
  }

  if (itemsNotExisting.length) {
    throw new ClientError(`Items ${itemsNotExisting.join(", ")} not found`);
  }

  return items;
};

export const handlePickupItems = async (
  item_ids: string[],
  client_id: string,
  pickup: IItem["pickup"],
  warehouse: IItem["warehouse"],
  user: reqUser,
  session: ClientSession,
  internal?: boolean
) => {
  const items = await validateFreePickupItems(item_ids, client_id, internal ? session : undefined);
  const { n, ok, nModified } = await Item.updateMany(
    {
      _id: { $in: item_ids },
      $or: [{ status: "returned" }, { status: "awaiting pickup" }],
    },
    {
      $set: { status: "available", warehouse, pickup, "timestamps.entered": new Date() },
      $push: {
        timeline: getFmtTimeline("available"),
        events: createEvent(user, "Item Picked Up", "Article ramassé"),
      },
    },
    { session }
  );
  if (nModified === item_ids.length) return items;
  throw new Error(`could not save all changes. [crit]`);
};

export const clearPickupDeliverer = async (pickup_id: string, deliverer_id: string | undefined, session: ClientSession) => {
  // if (!deliverer_id) return;
  // const otherPickup = await Pickup.exists({
  //   _id: { $ne: pickup_id },
  //   status: { $nin: ["fulfilled"] },
  //   "deliverer._id": deliverer_id,
  // });
  // if (otherPickup) return; // he can stay 'performing pickup'
  // let to_status = "available";
  // const isDelivering = await Order.exists({
  //   "deliverer._id": deliverer_id,
  //   status: { $nin: ["fulfilled"] },
  // });
  // if (isDelivering) to_status = "performing delivery";
  // await User.updateOne({ _id: deliverer_id }, { $set: { "deliverer.status": to_status } }, { session });
};

export const clearPickupItems = async (pickup_id: string, user: reqUser, session: ClientSession) => {
  await Item.updateMany(
    { "pickup._id": pickup_id },
    {
      $set: { status: "awaiting pickup" },
      $push: {
        timeline: getFmtTimeline("awaiting pickup"),
        events: createEvent(user, "Item awaiting pickup", "Article en attente de ramassage"),
      },
      $unset: { warehouse: "", deliverer: "", pickup: "" },
    },
    { session }
  );
};

export const markPickupItems = async (
  pickup_id: string,
  client_id: string,
  item_ids: string[],
  user: reqUser,
  session: ClientSession
): Promise<IItem[]> => {
  let itemsNotExisting = [...item_ids];
  const items = await Item.find({ _id: { $in: item_ids } }).lean();

  for (let item of items) {
    if (!["returned", "awaiting pickup"].includes(item.status)) {
      throw new ClientError(
        `Item ${item._id} cannot be picked up while it is ${item.status}`,
        `L'article ${item._id} ne peut pas être ramassé car il est ${item.status}`
      );
    }
    if (item.client._id !== client_id) {
      // item belongs to another client;
      throw new ClientError(
        `Item ${item._id} belongs to a different client`,
        `L'article ${item._id} appartient à un autre client`
      );
    }
    itemsNotExisting = itemsNotExisting.filter(id => id !== item._id);
  }

  if (itemsNotExisting.length) {
    throw new ClientError(`Items ${itemsNotExisting.join(", ")} not found`);
  }

  await Item.updateMany(
    { _id: { $in: item_ids } },
    {
      $set: { status: "undergoing pickup", pickup: { _id: pickup_id } },
      $push: {
        timeline: getFmtTimeline("undergoing pickup"),
        events: createEvent(user, "Item taken for pickup", "Article pris pour ramassage"),
      },
    },
    { session }
  );

  return items;
};

export const acceptPickupItems = async (
  pickup_id: string,
  client_id: string,
  item_ids: string[],
  warehouse: IItem["warehouse"],
  marked_items: IPickup["items"],
  user: reqUser,
  session: ClientSession
) => {
  let items = await Item.find({ _id: { $in: item_ids } }).lean(); // here's what i scanned;
  let nonExistantItems = [...item_ids];
  let markedButNotFound = marked_items?.map(it => it._id) || [];
  let unmarkedButFound: string[] = [];

  for (const item of items) {
    nonExistantItems = nonExistantItems.filter(id => id !== item._id);
    if (item.client._id !== client_id) {
      throw new ClientError(
        `Item ${item._id} belongs to a different client`,
        `L'article ${item._id} appartient à un autre client`
      ); // item belongs to another
    }

    if (!["awaiting pickup", "undergoing pickup", "returned"].includes(item.status)) {
      throw new ClientError(
        `Item ${item._id} cannot be picked up while it is ${item.status}`,
        `L'article ${item._id} ne peut pas être ramassé car il est ${item.status}`
      );
    }

    if (marked_items?.length) {
      const hasBeenMarked = marked_items.some(it => it._id === item._id);
      if (hasBeenMarked) {
        markedButNotFound = markedButNotFound.filter(id => id !== item._id);
      } else {
        unmarkedButFound = [...unmarkedButFound, item._id];
      }
    }
  }

  if (nonExistantItems.length) {
    throw new ClientError(`Item ${nonExistantItems[0]} does not exist`, `L'article ${nonExistantItems[0]} introuvable`);
  }

  const { ok, nModified } = await Item.updateMany(
    { _id: { $in: item_ids } },
    {
      $set: {
        status: "available",
        pickup: { _id: pickup_id },
        "timestamps.entered": new Date(),
        warehouse,
      },
      $push: {
        timeline: getFmtTimeline("available"),
        events: createEvent(user, "Item available", "Article disponible"),
      },
    },
    { session }
  );

  if (nModified !== item_ids.length) {
    throw new Error("could not save all changes. [crit]");
  }

  if (markedButNotFound.length) {
    const { ok } = await Item.updateMany(
      { _id: { $in: markedButNotFound } },
      {
        $set: { status: "missing" },
        $push: {
          timeline: getFmtTimeline("missing"),
          events: createEvent(user, "Item missing", "Article manquant"),
        },
      },
      { session }
    );
  }

  return items;
};

export const createPickupItems = async (
  pickup_id: string,
  client_id: string,
  field_products: { product_id: string; quantity: number }[],
  warehouse: IItem["warehouse"],
  user: reqUser,
  session: ClientSession
) => {
  const items: IItem[] = [];
  for (const specs of field_products) {
    let itms: any = await addItems({ ...specs, client_id }, user, session);
    items.push(...itms);
  }
  return await handlePickupItems(
    items.map(it => it._id),
    client_id,
    { _id: pickup_id },
    warehouse,
    user,
    session,
    true
  );
};

export const formatPickupProducts = async (
  field_products: { product_id: string; quantity: number }[],
  client_id: string
): Promise<ListProduct[]> => {
  const products: IPickup["products"] = [];

  for (const { product_id, quantity } of field_products) {
    const product = await Product.findOne({ _id: product_id }, "name image client._id refr").lean();
    if (!product) {
      throw new ClientError("product not found", `produit ${product_id} introuvable`);
    }
    if (client_id !== product.client._id) {
      throw new ClientError(
        `product ${product.name} doesn't belong to the same client`,
        `produit ${product.name} ne fait pas partie du même client`
      );
    }
    products.push({ product: { _id: product._id, name: product.name, image: product.image, refr: product.refr }, quantity });
  }

  return products;
};

export const addItemsToPickup = async (item_ids: string[], pickup: IPickup, user: reqUser, session: ClientSession) => {
  if (pickup.status !== "fulfilled") {
    throw new Error(`Cannot add Item to non fulfilled Pickup`);
  }

  for (const item_id of item_ids) {
    const item = await Item.findOne({ _id: item_id }, "+events");
    if (!item) throw new ClientError(`Item ${item_id} not found`, `Article ${item_id} introuvable`);

    if (!["awaiting pickup", "undergoing pickup", "returned"].includes(item.status)) {
      throw new ClientError(
        `Item ${item._id} cannot be picked up while it is ${item.status}`,
        `L'article ${item._id} ne peut pas être ramassé car il est ${item.status}`
      );
    }
    if (item.client._id !== pickup.client._id) {
      throw new ClientError(
        `Item client and Pickup client aren't the same`,
        `Le client de l'article et le client du ramassage ne sont pas les mêmes`
      );
    }

    item.status = "available";
    item.pickup = { _id: pickup._id };
    item.timestamps.entered = new Date();
    item.warehouse = pickup.warehouse!;
    item.timeline.push(getFmtTimeline("available"));
    item.events!.push(createEvent(user, "Item Available", "Article disponible"));
    await item.save({ session });

    pickup.items.push({ _id: item._id, product: { _id: item.product._id } });

    for (let { product, quantity } of pickup.products) {
      if (product._id !== item.product._id) continue;
      quantity += 1;
      return;
    }
    // no match;
    pickup.products.push({
      product: { _id: item.product._id, name: item.product.name, image: item.product.image },
      quantity: 1,
    });
  }

  return;
};

export const validatePickupDeliverer = async (deliverer_id: string, pickup_city: string) => {
  const warehouses = await getCityWarehouses(pickup_city);
  const deliverer = await User.findOne({
    _id: deliverer_id,
    role: "deliverer",
    "deliverer.warehouse._id": { $in: warehouses.map(wh => wh._id) },
  }).lean();
  if (deliverer?.role !== "deliverer")
    throw new ClientError(
      `Deliverer ${deliverer_id} not found in warehouse`,
      `Livreur ${deliverer_id} introuvable dans le depot`
    );
  return await getListDeliverer(deliverer);
};

const ITEMS_MISCOUNT_CONFIRM_TEXT = "items_miscount";

export const validatePickupItemsCount = async (
  pickup_items_count: number,
  submitted_items_count: number,
  confirm_text?: string
) => {
  if (confirm_text === ITEMS_MISCOUNT_CONFIRM_TEXT) return;
  if (pickup_items_count === submitted_items_count) return;

  throw new PromptError(
    `Expected ${pickup_items_count} items; Received ${submitted_items_count} items`,
    `${pickup_items_count} articles attendu; ${submitted_items_count} items recu`,
    ITEMS_MISCOUNT_CONFIRM_TEXT
  );
};

export const validatePackagingType = async (packaging_type: string, warehouse_id: string) => {
  if (!packaging_type) throw new ClientError("packaging type is required");
  const user = await User.findOne(
    { role: "warehouse", "warehouse._id": warehouse_id },
    "warehouse.fees.warehouse.packaging"
  ).lean();

  if (!user?.warehouse?.fees.warehouse.packaging) {
    throw new ClientError(`Inaccessible packaging fee for warehouse ${warehouse_id}`);
  }
  const match = user.warehouse.fees.warehouse.packaging.conditions.find(cond => cond.type === packaging_type);
  if (match) return packaging_type;
  throw new ClientError(`Could not find packaging type ${packaging_type}`);
};
