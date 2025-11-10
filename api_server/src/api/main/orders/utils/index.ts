import ClientError from "@linked/errors/ClientError";
import { Document } from "mongoose";
import { createEvent, getListDeliverer, getCityWarehouses, getListWarehouse } from "@config/utils/misc";
import { IItem, ItemOrder } from "@defs/item";
import { IOrder } from "@defs/order";
import { reqUser } from "@defs/request";
import { ListDeliverer, ListItem, ListProduct, ListWarehouse } from "@defs/utils";
import { IWarehouse } from "@defs/warehouse";
import Item from "@models/Item";
import Order from "@models/Order";
import Pickup from "@models/Pickup";
import Product from "@models/Product";
import Transfer from "@models/Transfer";
import User from "@models/User";
import { addProduct } from "@modulesA/products/services/addProduct";
import { idizeProductName } from "@modulesA/products/utils";
import { addTransfer } from "@modulesA/transfers/services/addTransfer";
import { editTransfer } from "@modulesA/transfers/services/editTransfer";
import { ClientSession, FilterQuery, QueryOptions, UpdateQuery } from "mongoose";
import { IProduct } from "@defs/product";
import { editItem } from "@modulesA/items/services/editItem";
import { getFmtTimeline } from "@config/linked/utils";
import { editOrder } from "../services/editOrder";
import PromptError from "../../../../config/linked/errors/PromptError";
import { addItems } from "../../items/services/addItems";
import { ticketSchema } from "../../../../config/linked/types/ticket";
import { getPreferredWarehouseID, getRankedWarehouses, updateWarehouseLastOrderTime } from "./dispatching";
import assert from "assert";
import { getReqUser } from "@modulesB/auth/utils/misc";

export const validateOrderProducts = async (
  field_products: { product_id: string; quantity: number; refr?: string }[],
  client: IProduct["client"],
  user: reqUser,
  session: ClientSession,
  forceProducts?: boolean
) => {
  const products: IOrder["products"] = [];

  for (const { product_id, quantity, refr } of field_products) {
    let product = await Product.findOne({
      "client._id": client._id,
      $or: [{ _id: product_id }, { id_name: idizeProductName(product_id, refr) }],
      deleted: { $ne: true },
    }).lean();

    if (!product && !forceProducts) throw new ClientError("product not found", "produit introuvable");

    product ||= await addProduct(
      { name: product_id, client_id: user.role === "client" ? undefined : client._id, refr },
      user,
      session
    );

    products.push({
      product: { _id: product._id, name: product.name, image: product.image, refr: product.refr },
      quantity,
    });
  }

  return products;
};

export const clearOrderDeliverer = async (order_id: string, deliverer_id: string | undefined, session: ClientSession) => {
  // if (!deliverer_id) return;
  // const otherOrder = await Order.exists({
  //   _id: { $ne: order_id },
  //   status: { $nin: ["fulfilled"] },
  //   "deliverer._id": deliverer_id,
  // });
  // if (otherOrder) return; // he can stay 'performing delivery';
  // let to_status = "available";
  // const isPickingUp = await Pickup.exists({
  //   "deliverer._id": deliverer_id,
  //   status: { $nin: ["fulfilled"] },
  // });
  // if (isPickingUp) to_status = "performing pickup";
  // await User.updateOne({ _id: deliverer_id, role: "deliverer" }, { $set: { "deliverer.status": to_status } }, { session });
};

export const reserveOrderItems = async (
  order: IOrder,
  user: reqUser,
  session: ClientSession
): Promise<{
  status: "pending" | "awaiting transfer" | "awaiting pickup";
  reserved_items?: ListItem[];
  locked_items?: boolean;
  warehouse: IOrder["warehouse"];
}> => {
  const warehouses = await getCityWarehouses(order.target.city);
  let sortedWarehouses: ListWarehouse[] = [];

  if (order.warehouse?._id) {
    const wh = warehouses.find(wh => wh._id === order.warehouse!._id);
    if (wh) sortedWarehouses.push(wh);
  } else {
    const getRankedWarehouseIDs = await getRankedWarehouses(
      warehouses.map(wh => ({
        _id: wh._id,
      }))
    );
    sortedWarehouses = getRankedWarehouseIDs.map(wh_id => warehouses.find(wh => wh._id === wh_id)!);
  }

  // try to make orders pending starting with preferred order
  for (const warehouse of sortedWarehouses) {
    const result = await makeOrderPendingAndReserveItems(order, warehouse, session);
    if (!result) continue;

    await updateWarehouseLastOrderTime({ warehouse_id: warehouse._id, order_id: order._id });
    return { ...result, status: "pending", warehouse: warehouse! };
  }

  // try to create transfers to warehouses, starting from the preferred warehouse
  for (const warehouse of sortedWarehouses) {
    const result = await createAutoTransfer(
      order,
      order.products.map(({ product, quantity }) => ({ product_id: product._id, quantity })),
      { _id: warehouse._id, lock_items: warehouse.options.lock_items },
      user,
      session
    );
    if (!result) continue;

    await updateWarehouseLastOrderTime({ warehouse_id: warehouse._id, order_id: order._id });
    return { status: "awaiting transfer", locked_items: order.locked_items, warehouse };
  }

  // no transfer no pending => just wait for pickup.

  if (order.client.lock_items === true) {
    const alreadyLockedItems = await Item.exists({ "locked_order._id": order._id });
    if (!alreadyLockedItems) {
      await addItems(
        { products: order.products.map(prod => ({ product_id: prod.product._id, quantity: prod.quantity })) },
        // @ts-ignore
        { ...user, role: "client", client: order.client },
        session,
        { locked_order_id: order._id }
      );
      // only if client lock is true, otherwise order_locked becomes true after transfer
      order.locked_items = true;
    }
  }

  if (sortedWarehouses[0]) {
    await updateWarehouseLastOrderTime({ warehouse_id: sortedWarehouses[0]._id, order_id: order._id });
  }

  return { status: "awaiting pickup", locked_items: order.locked_items, warehouse: sortedWarehouses[0] };
};

async function makeOrderPendingAndReserveItems(order: IOrder, preferred_warehouse: ListWarehouse, session: ClientSession) {
  const itemsToReserve: ListItem[] = [];
  const productsMissing: { product_id: string; quantity: number }[] = [];

  for (const { product, quantity } of order.products) {
    let filter: FilterQuery<IItem> | undefined;

    if (order.locked_items) {
      filter = {
        "product._id": product._id,
        "locked_order._id": order._id,
        "warehouse._id": preferred_warehouse._id,
        // @ts-ignore
        status: { $in: ["available", "with deliverer"] },
      };
    } else {
      filter = {
        "product._id": product._id,
        "warehouse._id": preferred_warehouse._id,
        reserved_order: { $exists: false },
        reserved_transfer: { $exists: false },
        locked_order: { $exists: false },
        replacement_order: { $exists: false },
        status: "available",
      };

      // even if order is not locked items, if warehouse is => do not consider items... require transfer
      if (preferred_warehouse.options.lock_items) filter["non_existant_field"] = 1; // will return no items
    }

    // if (order.deliverer) filter["deliverer._id"] = order.deliverer._id;
    const totalItems = await getItemsWithSession(filter!, !order.locked_items ? quantity : 99, session);
    // ^ above, if order has locked items, don't just look for the quantity requested of the product.
    //   look for all requested product items locked for the order.
    //   this will allow catching errors where more items of a product are locked, than needed.

    // console.log(totalItems, filter);
    // throw new Error("error");

    if (totalItems.length > quantity) {
      if (order.locked_items) {
        throw new Error(
          `order ${order._id} needs ${quantity} items of product ${product._id}, but has locked ${totalItems.length}`
        );
      }
      throw new Error("database error. [crit]");
    }

    if (totalItems.length !== quantity) {
      // if (order.locked_items) {
      //   throw new Error(`Order items locked but could not be found`);
      // }
      productsMissing.push({
        product_id: product._id,
        quantity: quantity - totalItems.length,
      });
      continue; // no need to reserve, will need transfer for missing items
    }

    itemsToReserve.push(...totalItems.map(it => ({ _id: it._id, product: { _id: it.product._id } }))); // items ok for this product
  }

  if (!productsMissing.length) {
    await reserveItems(
      itemsToReserve.map(it => it._id),
      { _id: order._id, target: order.target },
      session
    );

    await handleTrackedItems(
      itemsToReserve.map(it => it._id),
      order._id,
      session
    );

    return {
      reserved_items: itemsToReserve,
      locked_items: order.locked_items,
    };
  }
}

async function createAutoTransfer(
  order: IOrder,
  products: { product_id: string; quantity: number }[],
  destWarehouse: { _id: string; lock_items: boolean },
  user: reqUser,
  session: ClientSession
) {
  // if order is already awaiting transfer, make sure the transfer isn't cancelled or fulfilled
  if (order.status === "awaiting transfer") {
    // transfer stuck due to items.
    const ongoingTransfer = await Transfer.findOne({
      "order._id": order._id,
      tainted: { $ne: true },
      // @ts-ignore
      status: { $nin: ["cancelled", "fulfilled"] },
    });

    // if the transfer is not done don't create another.
    if (ongoingTransfer) return { created: true };
  }

  const sourceWarehouse = await User.findOne(
    {
      "warehouse._id": { $ne: destWarehouse._id },
      role: "warehouse",
      "warehouse.main": true,
      isMainUser: true,
      $nor: [{ "warehouse.city": order.target.city }, { "warehouse.working_cities": order.target.city }],
    },
    undefined,
    { projection: { "warehouse._id": 1 } }
  ).lean();

  if (!sourceWarehouse?.warehouse) return;

  try {
    await addTransfer(
      {
        from_warehouse: sourceWarehouse.warehouse._id,
        to_warehouse: destWarehouse._id,
        products,
        // locked_items: target_wh.warehouse.options.lock_items,
      },
      // @ts-ignore
      { ...user, role: "client", client: order.client },
      session,
      { order_id: order._id, alreadyLockedItems: order.locked_items }
    );
    return { locked_transfer_items: destWarehouse.lock_items };
  } catch (err) {
    console.log(err);

    return;
  }
}

async function reserveItems(item_ids: string[], order: ItemOrder, session: ClientSession) {
  const { n, nModified } = await Item.updateMany({ _id: { $in: item_ids } }, { $set: { reserved_order: order } }, { session });
  if (n !== item_ids.length) {
    throw new Error("items not found [crit]");
  }
}
export const validateInProgressOrder = async (
  order: IOrder,
  user: reqUser,
  session: ClientSession,
  retries = 1
): Promise<void> => {
  if (user.role !== "deliverer") {
    throw new Error(`${user.role} cannot start delivery. [crit]`);
  }

  if (order.locked_items) {
    const locked_items: IItem[] = await Item.find({ "locked_order._id": order._id }, "product deliverer").lean();
    for (const { product, quantity } of order.products) {
      const lockedCount = locked_items.filter(item => item.product._id === product._id).length;
      if (lockedCount === quantity) continue;
      // throw new Error(`Order locked ${lockedCount} items of product ${product._id} when ${quantity} was needed.`);
    }
    return;
  }

  let reservedNotWithDeliverer = await Item.find({ "reserved_order._id": order._id, "deliverer._id": { $ne: user._id } });
  // console.log(`reserved not with deliverer`, reservedNotWithDeliverer);
  if (reservedNotWithDeliverer.length === 0) return; //return [];

  const swappedItemIds: string[] = [];

  // go through deliverer inventory for swap
  for (const missingItem of reservedNotWithDeliverer) {
    // console.log("looking for swap within inventory");
    const swappableItem = await Item.findOne({
      _id: { $nin: swappedItemIds },
      "product._id": missingItem.product._id,
      "warehouse._id": missingItem.warehouse!._id,
      status: "with deliverer",
      "deliverer._id": user._id,
      reserved_order: { $exists: false },
    });

    if (!swappableItem) continue;
    reservedNotWithDeliverer = reservedNotWithDeliverer.filter(item => item._id !== missingItem._id);
    swappedItemIds.push(swappableItem._id);
    [swappableItem.reserved_order, missingItem.reserved_order] = [missingItem.reserved_order, swappableItem.reserved_order];
    await swappableItem.save({ session });
    await missingItem.save({ session });
    // console.log(`foudn swap wihthin inventory`);
  }

  if (reservedNotWithDeliverer.length === 0) return; // return [];

  // look through his inventory for orders not in progress
  for (const missingItem of reservedNotWithDeliverer) {
    // console.log("looking for swap for with items reserved for orders not started ");
    const ordersNotStarted = (
      await Order.find(
        {
          _id: { $ne: order._id },
          // "deliverer._id": user._id,
          reserved: true,
          $or: [{ status: "draft" }, { status: "pending" }, { status: "problem" }],
          "products.product._id": missingItem.product._id,
        },
        "_id"
      ).lean()
    ).map(order => order._id);

    const swappableItem = await Item.findOne({
      _id: { $nin: swappedItemIds },
      status: "with deliverer",
      "deliverer._id": user._id,
      "product._id": missingItem.product._id,
      "warehouse._id": missingItem.warehouse!._id,
      "reserved_order._id": { $in: ordersNotStarted },
      reserved_transfer: { $exists: false },
    });
    if (!swappableItem) continue;
    reservedNotWithDeliverer = reservedNotWithDeliverer.filter(item => item._id !== missingItem._id);
    swappedItemIds.push(swappableItem._id);
    [swappableItem.reserved_order, missingItem.reserved_order] = [missingItem.reserved_order, swappableItem.reserved_order];
    await swappableItem.save({ session });
    await missingItem.save({ session });
    // console.log("found swap for item of order not started");
  }

  if (reservedNotWithDeliverer.length === 0) return; //return [];

  // go through deeper look
  for (const missingItem of reservedNotWithDeliverer) {
    // console.log("seeking swap for unswappable item");
    // items deliverer cant swap because they are used
    const preSwaps = await Item.find({
      _id: { $nin: swappedItemIds },
      "product._id": missingItem.product._id,
      "warehouse._id": missingItem.warehouse!._id,
      status: "with deliverer",
      "deliverer._id": user._id,
      reserved_order: { $exists: true },
      "reserved_order._id": { $ne: missingItem.reserved_order!._id },
    });

    for (const preSwap of preSwaps) {
      const order = await Order.find({ _id: preSwap.reserved_order!._id }).lean();
      if (!order) throw new Error(`item reserved_order ${preSwap.reserved_order!._id} not found`);
      // @ts-ignore // if item is really needed can't include it here
      if (!["pending", "draft", "problem"].includes(order.status)) continue;

      // an item that can make the unswappable item swappable
      const swappableItem = await Item.findOne({
        _id: { $nin: swappedItemIds },
        "product._id": missingItem.product._id,
        "warehouse._id": missingItem.warehouse!._id,
        // @ts-ignore
        status: order.status === "in progress" ? "with deliverer" : { $in: ["with deliverer", "available"] },
        // @ts-ignore
        "deliverer._id": order.status === "in progress" ? order.deliverer!._id : { $ne: "anything" },
        reserved_order: { $exists: false },
        reserved_transfer: { $exists: false },
      });

      if (!swappableItem) continue;
      // console.log(`missingItem  `, missingItem, "item thats reserved but not with the deliverer \n");
      // console.log(`preswap `, preSwap, "item the deliverer would like to swap out but is also needed \n");
      // console.log(`swappable `, swappableItem, " item that can be used to swap the unswappable item so deliverer can swap\n");

      [preSwap.reserved_order, swappableItem.reserved_order, missingItem.reserved_order] = [
        missingItem.reserved_order,
        preSwap.reserved_order,
        swappableItem.reserved_order,
      ];

      swappedItemIds.push(preSwap._id, swappableItem._id);
      reservedNotWithDeliverer = reservedNotWithDeliverer.filter(item => item._id !== missingItem._id);
      await preSwap.save({ session });
      await missingItem.save({ session });
      await swappableItem.save({ session });
      // console.log("found swap for unswappable ");
      break;
    }
  }
  if (reservedNotWithDeliverer.length === 0) return;
  const product_id = reservedNotWithDeliverer[0].product._id;
  if (retries) {
    const autoRemediated = await remediateOrderExtraReserved(order, user._id);
    if (autoRemediated) return validateInProgressOrder(order, user, session, 0);
  }

  throw new ClientError(`not enough items of product ${product_id}`, `pas assez d'articles du produit ${product_id}`);
};

async function remediateOrderExtraReserved(order: IOrder, deliverer_id: string) {
  let remediated = false;

  for (const { product, quantity } of order.products) {
    const reservedItems = await Item.find(
      { "reserved_order._id": order._id, "product._id": product._id },
      "_id deliverer"
    ).lean();

    if (reservedItems.length === quantity) continue;
    if (reservedItems.length < quantity) {
      throw new Error(`Should not have less reserved items than required quantity (${reservedItems.length}-${quantity})`);
    }
    const sortedByDisposability = ([...reservedItems] as IItem[]).sort((a, b) => {
      if (a.deliverer?._id === deliverer_id) return 1;
      if (b.deliverer?._id === deliverer_id) return -1;
      if (!a.deliverer) return -1;
      if (!b.deliverer) return 1;
      return 0;
    });

    const removableItems = sortedByDisposability.slice(0, reservedItems.length - quantity);

    const { ok, n, nModified } = await Item.updateMany(
      { _id: { $in: removableItems.map(it => it._id) } },
      { $unset: { reserved_order: "" } }
    );
    if (ok) remediated = true;
  }
  return remediated;
}

// export const validateInProgressOrder = async (order: IOrder, user: reqUser, session: ClientSession) => {
//   if (user.role !== "deliverer") {
//     throw new Error(`${user.role} cannot start delivery. [crit]`);
//   }
//   const initallyReservedItems = await Item.find({ "reserved_order._id": order._id });
//   const delivererItems = await Item.find({ status: "with deliverer", "deliverer._id": user._id });
//   const finalItems: Array<Document & IItem> = [];

//   for (const { product, quantity } of order.products) {
//     const actuallyReserved = await validateInProgressProductItems(
//       product._id,
//       quantity,
//       initallyReservedItems.filter(item => item.product._id === product._id),
//       delivererItems.filter(item => item.product._id === product._id),
//       user.deliverer.warehouse,
//       session
//     );

//     finalItems.push(...actuallyReserved);
//   }

//   return finalItems.map(it => ({ _id: it._id, product: { _id: it.product._id } }));
// };

// export const validateInProgressProductItems = async (
//   product_id: string,
//   quantity: number,
//   reserved_items: Array<Document & IItem>,
//   deliverer_items: Array<Document & IItem>,
//   warehouse: ListWarehouse,
//   session: ClientSession
// ) => {
//   if (reserved_items.length !== quantity) {
//     throw new Error(`Reserved ${reserved_items.length} items of product ${product_id}; expected ${quantity}`);
//   }

//   // reserved items that aren't with the deliverer
//   const reservedNotWithDeliverer = reserved_items.filter(it => !deliverer_items.some(item => item._id === it._id));

//   // if all are with deliverer just end.
//   if (reservedNotWithDeliverer.length === 0) return reserved_items;

//   const actuallyReservedItems = deliverer_items.filter(item => reserved_items.some(it => it._id === item._id));
//   // const notReservedDelivererItems = deliverer_items.filter(item => !reserved_items.some(it => it._id === item._id));

//   for (const itemNotWithDeliverer of reservedNotWithDeliverer) {
//     // item is either available in warehouse
//     // or with a deliverer that can deliverer this order too;

//     // if its with the warehouse swap that item with an item that the eliverer has that he's not currently delivering;
//     if (itemNotWithDeliverer.status === "available") {
//       const swappableItem = swappableDelivererItems.shift();
//       if (!swappableItem)
//         throw new ClientError(`not enough items of product ${product_id}`, `pas assez d'articles du produit ${product_id}`);
//       // swap the two
//       [swappableItem.reserved_order, itemNotWithDeliverer.reserved_order] = [
//         itemNotWithDeliverer.reserved_order,
//         swappableItem.reserved_order,
//       ];

//       await swappableItem.save({ session });
//       await itemNotWithDeliverer.save({ session });

//       actuallyReservedItems.push(swappableItem);
//       continue;
//     }

//     // if the reserved item is with another deliverer
//     if (itemNotWithDeliverer.status === "with deliverer") {
//       const swappableItem = swappableDelivererItems.shift();
//       if (!swappableItem)
//         throw new ClientError(`not enough items of product ${product_id}`, `pas assez d'articles du produit ${product_id}`);

//       // if the deliverers item is not reserved for anything then just swap
//       if (!swappableItem.reserved_order) {
//         swappableItem.reserved_order = itemNotWithDeliverer.reserved_order;
//         itemNotWithDeliverer.reserved_order = undefined;

//         await swappableItem.save({ session });
//         await itemNotWithDeliverer.save({ session });

//         actuallyReservedItems.push(swappableItem);
//         continue;
//       }

//       const okDeliverers = await getOrderDeliverers(warehouse._id);

//       // if the deliverers item is reserved for something
//       if (swappableItem.reserved_order) {
//         // if the (item that's not with the deliverer)'s deliverer can deliver the reserved order of the swap item, swap

//         // if he can deliverer then swap
//         if (okDeliverers.includes(itemNotWithDeliverer.deliverer._id)) {
//           [swappableItem.reserved_order, itemNotWithDeliverer.reserved_order] = [
//             itemNotWithDeliverer.reserved_order,
//             swappableItem.reserved_order,
//           ];

//           await swappableItem.save({ session });
//           await itemNotWithDeliverer.save({ session });

//           actuallyReservedItems.push(swappableItem);
//           continue;
//         } else {
//           // if he cannot deliverer it find a corresponding item that's either available or with a deliverer that can deliverer this order and swap
//           const alternativeItem = await Item.findOne({
//             // except_id?
//             "product._id": swappableItem.product._id,
//             "warehouse._id": swappableItem.warehouse!._id,
//             reserved_order: { $exists: false },
//             reserved_transfer: { $exists: false },
//             $or: [{ status: "available" }, { status: "with deliverer", "deliverer._id": { $in: okDeliverers } }],
//           });
//           if (!alternativeItem)
//             throw new ClientError(`not enough items of product ${product_id}`, `pas assez d'articles du produit ${product_id}`);
//           // do triple swap
//           [swappableItem.reserved_order, itemNotWithDeliverer.reserved_order, alternativeItem.reserved_order] = [
//             itemNotWithDeliverer.reserved_order,
//             alternativeItem.reserved_order,
//             swappableItem.reserved_order,
//           ];

//           await swappableItem.save({ session });
//           await itemNotWithDeliverer.save({ session });
//           await alternativeItem.save({ session });

//           actuallyReservedItems.push(swappableItem);
//           continue;
//         }
//       }
//     }
//   }
//   return actuallyReservedItems;
// };

// const getSwappableDelivererItems = async (deliverer_items: Array<IItem & Document>, session: ClientSession) => {
//   const unused_items: Array<IItem & Document> = [];
//   const thirdSwapIds: string[] = [];

//   for (const item of deliverer_items) {
//     if (item.reserved_order) {
//       const order = await Order.findOne({ _id: item.reserved_order._id }).lean();
//       if (!order) throw new Error(`item reserved order ${item.reserved_order._id} cannot be found`);
//       switch (order.status) {
//         case "pending":
//           continue;
//         case "problem":
//           continue;
//         case "in progress":
//           // dont let the same item be used to start multiple orders
//           // so find a free item with the reserved order's deliverer and swap with that.
//           const thirdItem = await Item.findOne({
//             _id: { $nin: thirdSwapIds },
//             "deliverer._id": order.deliverer._id,
//             status: "with deliverer",
//             "product._id": item.product._id,
//             "warehouse._id": item.warehouse!._id,
//             reserved_order: { $exists: false },
//           });
//           if (thirdItem) {
//             thirdItem.reserved_order = item.reserved_order;
//             await thirdItem.save({ session });
//             thirdSwapIds.push(thirdItem._id);
//             continue;
//           }
//           break;
//         default:
//           throw new Error(`Unexepected order status: ${order.status} having reserved items`);
//       }
//     }
//     unused_items.push(item);
//   }

//   // sort by not reserved first
//   return unused_items;
// };
export const validateFulfilledOrderItemsUpdated = async (
  order: IOrder,
  item_ids: string[],
  user: reqUser,
  session: ClientSession
) => {
  if (order.locked_items) {
    const lockedItems: IItem[] = await Item.find({ "locked_order._id": order._id }, "product deliverer").lean();
    let lockedItemsIncluded = lockedItems;

    if (item_ids.length) {
      lockedItemsIncluded = lockedItems.filter(item => item_ids.includes(item._id));
    }

    for (const { product, quantity } of order.products) {
      const lockedCount = lockedItemsIncluded.filter(item => item.product._id === product._id).length;
      if (lockedCount === quantity) continue;
      // throw new Error(`Order locked ${lockedCount} items of product ${product._id} when ${quantity} was needed.`);
    }

    if (lockedItemsIncluded.length !== lockedItems.length) {
      console.log(
        `DEBUG: Order ${order._id} locked items ${lockedItems.length} but only ${lockedItemsIncluded.length} were included in the delivery`
      );
    }
    // update the scanned items to new delivered status
    const { nModified } = await Item.updateMany(
      { _id: { $in: lockedItemsIncluded.map(it => it._id) } },
      {
        $set: { status: "delivered", order: { _id: order._id, target: order.target } },
        $push: {
          timeline: getFmtTimeline("delivered"),
          events: createEvent(user, "Item Delivered", "article livré"),
        },
        $unset: { reserved_order: "", deliverer: "" },
      },
      { session }
    );

    if (nModified !== lockedItemsIncluded.length) {
      throw new Error(`not all modified; makes no sense`);
    }

    return {
      items: lockedItemsIncluded.map(item => ({ _id: item._id, product: { _id: item.product._id } })),
      products: order.products,
    };
  }

  // items scanned by delivered
  const scannedItems = await Item.find({ _id: { $in: item_ids } });

  const itemNotFound = item_ids.find(id => !scannedItems.some(it => it._id === id));
  if (itemNotFound) {
    throw new ClientError(`item ${itemNotFound} not found`, `article ${itemNotFound} introuvable`);
  }

  // items reserved for order
  const reservedItems = await Item.find({ "reserved_order._id": order._id });

  // items scanned but weren't reserved for this order
  let scannedButNotReserved = scannedItems.filter(scannedItem => scannedItem.reserved_order?._id !== order._id);

  // items reserved but weren't scanned on delivery
  let reservedButNotScanned = reservedItems.filter(
    reservedItem => !scannedItems.some(scannedItem => scannedItem._id === reservedItem._id)
  );

  // total number of needed items as per products quantities.
  const totalNeededCount = order.products.reduce((sum, product) => product.quantity + sum, 0);

  // if not enough scanned and no variable products throw error
  if (totalNeededCount !== scannedItems.length && !order.variableProducts) {
    throw new ClientError(
      `Expected ${totalNeededCount}, received ${scannedItems.length}`,
      `S'attend a ${totalNeededCount} articles, a recu ${scannedItems.length}`
    );
  }

  // if there are more reserved than scanned
  if (reservedItems.length !== scannedItems.length) {
    if (!order.variableProducts) {
      // if variable products let slide
    }

    // not variable products
    if (!order.variableProducts) {
      // erroneous count reserved, allow variable products
      if (totalNeededCount !== reservedItems.length) {
        order.variableProducts = true;
      }

      // surplus reserved count
      const overReservedCount = reservedItems.length - totalNeededCount;
      // deficit reserved count
      const underReservedCount = totalNeededCount - reservedItems.length;

      // if scanned less than reserved
      if (scannedItems.length < reservedItems.length) {
        // unscanned reserved
        const underScannedCount = reservedItems.length - scannedItems.length;
        // if missing scanned items is not equivalent to overreserved throw error
        if (underScannedCount !== overReservedCount) {
          throw new ClientError("missing products", "produits manquants");
        }
      }

      // if more scanned than reserved
      if (scannedItems.length > reservedItems.length) {
        const overScannedCount = scannedItems.length - reservedItems.length;
        // if overscanned not equivalent to undereserved throw error

        if (overScannedCount !== underReservedCount) {
          throw new ClientError("An extra item was included", "Un article supplémentaire a été inclus");
        }
      }
    }
  }
  const deliveredProducts: { [product_id: string]: ListProduct } = {};
  // validate products
  for (const scannedItem of scannedItems) {
    const orderProduct = order.products.find(product => product.product._id === scannedItem.product._id);
    if (!orderProduct) throw new ClientError(`Item ${scannedItem._id} does not belong in order`);
    deliveredProducts[scannedItem.product._id] ??= { product: orderProduct.product, quantity: 0 };
    deliveredProducts[scannedItem.product._id].quantity += 1;
  }

  // manage swaps
  for (let scannedButNotReservedItem of scannedButNotReserved) {
    // same product item that can be swapped
    const unscannedSwappableItem = reservedButNotScanned.find(item => item.product._id === scannedButNotReservedItem.product._id);
    if (!unscannedSwappableItem) {
      // if item is not needed for anything, plus order is variable products, let slide
      if (!scannedButNotReservedItem.reserved_order && !scannedButNotReservedItem.reserved_transfer && order.variableProducts) {
        continue;
      }

      throw new ClientError(
        `item ${scannedButNotReservedItem._id} not reserved. Reserved are: ${reservedItems
          .map(item => `${item._id} (${item.status})`)
          .join(", ")}`
      );
    }

    // swap the unreserved and reserved
    [
      scannedButNotReservedItem.reserved_order,
      unscannedSwappableItem.reserved_order,
      scannedButNotReservedItem.reserved_transfer,
      unscannedSwappableItem.reserved_transfer,
    ] = [
      unscannedSwappableItem.reserved_order,
      scannedButNotReservedItem.reserved_order,
      unscannedSwappableItem.reserved_transfer,
      scannedButNotReservedItem.reserved_transfer,
    ];

    await unscannedSwappableItem.save({ session });
    // await scannedButNotReservedItem.save({ session }); // save later after full update to delivered status

    // remove from the list of reserved
    reservedButNotScanned = reservedButNotScanned.filter(item => item._id !== unscannedSwappableItem._id);
    scannedButNotReserved = scannedButNotReserved.filter(item => item._id !== scannedButNotReservedItem._id);
  }

  if (scannedButNotReserved.length && !order.variableProducts) {
    throw new ClientError(`Too many items scanned ${scannedButNotReserved.join(", ")}`);
  }

  if (reservedButNotScanned.length && !order.variableProducts) {
    throw new ClientError(`Missing items ${reservedButNotScanned.join(", ")}`);
  }

  // update the scanned items to new delivered status
  const { nModified } = await Item.updateMany(
    { _id: { $in: item_ids } },
    {
      $set: { status: "delivered", order: { _id: order._id, target: order.target } },
      $push: {
        timeline: getFmtTimeline("delivered"),
        events: createEvent(user, "Item Delivered", "article livré"),
      },
      $unset: { reserved_order: "", deliverer: "" },
    },
    { session }
  );

  if (nModified !== scannedItems.length) {
    throw new Error(`not all modified; makes no sense`);
  }

  // unreserve unused items
  if (reservedButNotScanned.length > 0) {
    const { ok, n, nModified } = await Item.updateMany(
      { _id: { $in: reservedButNotScanned.map(it => it._id) }, "reserved_order._id": order._id },
      { $unset: { reserved_order: "" } },
      { session }
    );
    if (!ok) throw new Error("Could not unreserve unused items");
  }

  return {
    items: scannedItems.map(item => ({ _id: item._id, product: { _id: item.product._id } })),
    products: Object.values(deliveredProducts),
  };
};

export const validateFulfilledOrderItems = async (order: IOrder, item_ids: string[], user: reqUser, session: ClientSession) => {
  throw new Error("obsolete fn");
  // commented for triggering type error
  // const deliveredItems: ListItem[] = [];
  // const deliveredProducts: { [key: string]: ListProduct } = {};
  // const items = await Item.find({ _id: { $in: item_ids } }).lean();
  // const reserved_items = await Item.find({ "reserved_order._id": order._id });

  // const itemNotFound = item_ids.find(id => !items.some(it => it._id === id));
  // if (itemNotFound) {
  //   throw new ClientError(`item ${itemNotFound} not found`, `article ${itemNotFound} introuvable`);
  // }

  // const reservedItems = await getReservedOrderItems(order._id);
  // let itemsReservedButNotUsed = reservedItems.filter(item => !item_ids.some(id => item._id === id));

  // for (let item of items) {
  //   deliveredItems.push({ _id: item._id, product: { _id: item.product._id } });
  //   deliveredProducts[item.product._id] ??= {
  //     product: {
  //       _id: item.product._id,
  //       name: item.product.name,
  //       image: item.product.image,
  //     },
  //     quantity: 0,
  //   };
  //   deliveredProducts[item.product._id].quantity += 1;

  //   if (item.status !== "with deliverer" || item.deliverer?._id !== order.deliverer!._id) {
  //     item = await editItem(item._id, { status: "with deliverer" }, user, session);
  //   }

  //   if (item.reserved_order?._id === order._id) {
  //     itemsReservedButNotUsed = itemsReservedButNotUsed.filter(it => it._id !== item._id);
  //     continue;
  //   } // if the item was reserved for this order move on>>
  //   // otherwise find an item that actually was reserved and unreserve it.
  //   const swapItem = itemsReservedButNotUsed.find(it => it.product._id === item.product._id);

  //   if (!swapItem) {
  //     throw new ClientError(
  //       `item ${item._id} not reserved for this`,
  //       `l'article ${item._id} n'est pas réservé pour cette commande`
  //     );
  //   }

  //   itemsReservedButNotUsed = itemsReservedButNotUsed.filter(it => it._id !== swapItem._id);

  //   const change: UpdateQuery<IItem> = !!item.reserved_order
  //     ? { $set: { reserved_order: item.reserved_order } }
  //     : { $unset: { reserved_order: "" } };

  //   const { n, nModified } = await Item.updateOne(
  //     {
  //       _id: swapItem._id,
  //       // "deliverer._id": order.deliverer!._id, // deliverers items should be the ones reserved!
  //       "product._id": item.product._id,
  //     },
  //     change,
  //     { session }
  //   );

  //   if (n !== 1) {
  //     throw new ClientError("item not found with deliverer", "article introuvable chez le livreur");
  //     // const isProduct = await Item.exists({'_id': swapItem._id})
  //   }
  //   if (nModified !== 1) {
  //     throw new Error("value not modifed. [crit]");
  //   }

  //   if (item.reserved_order) {
  //   }
  // }

  // if (reserved_items!.length < deliveredItems.length) {
  //   throw new ClientError("An extra item was included", "Un article supplémentaire a été inclus");
  // }

  // if (itemsReservedButNotUsed.length) {
  //   if (!order.variableProducts) {
  //     // total number of needed items as per products quantities.
  //     const neededItems = order.products.reduce((sum, product) => product.quantity + sum, 0);

  //     // more items reserved than total needed
  //     const addtionalItemsReserved = reserved_items.length > neededItems;

  //     // if extra items were reserved, act as if order is variableProducts and autoremediate, if not call error.
  //     if (!addtionalItemsReserved) {
  //       throw new ClientError("missing products", "produits manquants");
  //     }
  //   }

  //   const { nModified } = await Item.updateMany(
  //     {
  //       _id: { $in: itemsReservedButNotUsed.map(it => it._id) },
  //     },
  //     {
  //       $set: { status: "with deliverer" },
  //       $unset: { reserved_order: "" },
  //       $push: {
  //         timeline: getFmtTimeline("with deliverer"),
  //         events: createEvent(user, "Item returned to deliverer", "article retourné au livreur"),
  //       },
  //     },
  //     { session }
  //   );

  //   if (nModified !== itemsReservedButNotUsed.length) {
  //     throw new Error(`not all items were modified. [crit]`);
  //   }
  // }

  // const { nModified } = await Item.updateMany(
  //   { _id: { $in: item_ids } },
  //   {
  //     $set: { status: "delivered", order: { _id: order._id, target: order.target } },
  //     $push: {
  //       timeline: getFmtTimeline("delivered"),
  //       events: createEvent(user, "Item Delivered", "article livré"),
  //     },
  //     $unset: { reserved_order: "", deliverer: "" },
  //   },
  //   { session }
  // );

  // if (nModified !== item_ids.length) {
  //   throw new Error(`not all modified; makes no sense`);
  // }

  // return {
  //   items: deliveredItems,
  //   products: Object.values(deliveredProducts),
  // };
};

export const unreserveOrderItems = async (order_id: string, session: ClientSession) => {
  const items: IItem[] = await Item.find({ "reserved_order._id": order_id }, "status warehouse.main").lean();
  const { ok, n, nModified } = await Item.updateMany(
    { _id: { $in: items.map(it => it._id) } },
    { $unset: { reserved_order: "" } },
    { session }
  );
  if (!ok) {
    throw new Error("could not save changes. [crit]");
  }

  return items.map(it => ({ _id: it._id, status: it.status, isHome: it.warehouse!.main }));
};

export const revertDeliveredItems = async (order: IOrder, session: ClientSession) => {
  const { nModified, n } = await Item.updateMany(
    { status: "delivered", "order._id": order._id },
    {
      $set: {
        status: "with deliverer",
        reserved_order: { _id: order._id, target: order.target },
        deliverer: order.deliverer!,
      },
      $pull: { events: { en: "Item Delivered" }, timeline: { $regex: /^delivered/ } },
      $unset: { order: "" },
    },
    { session }
  );

  if (nModified !== order.items!.length) {
    throw new Error("could not save all changes. [crit]");
  }
};

export const countInstances = (array: string[], key: string) => {
  return array.reduce((sum, str) => (str === key ? sum + 1 : sum), 0);
};

export const cancelTransfers = async (order_id: string, user: reqUser, session: ClientSession) => {
  // @ts-ignore
  const transfers = await Transfer.find({ "order._id": order_id, status: { $nin: ["cancelled", "fulfilled"] } }, "_id")
    .session(session)
    .lean();
  for (const { _id } of transfers) {
    const t = await editTransfer(_id, { status: "cancelled" }, user, session, {
      event: "Order Change",
      related: `order ${order_id}`,
    });
    await t.save({ session });
  }
};

export const getItemsWithSession = async (filter: FilterQuery<IItem>, limit: number, session: ClientSession) => {
  const itemsInSession = await Item.find(filter).limit(limit).lean().session(session);

  if (itemsInSession.length === limit) return itemsInSession;

  const itemsOutSession = await Item.find({ ...filter, _id: { $nin: itemsInSession.map(it => it._id) } })
    .limit(limit - itemsInSession.length)
    .lean();

  return [itemsInSession, itemsOutSession].flat();
};

export const validateOrderCity = async (city: string) => {
  const warehouseUser = await User.findOne(
    {
      "warehouse.options.orders": true,
      "warehouse.working_cities": city,
    },
    "name phone image role warehouse._id warehouse.city"
  ).lean();

  if (warehouseUser?.role === "warehouse") {
    return {
      _id: warehouseUser.warehouse._id,
      city: warehouseUser.warehouse.city,
      user: {
        _id: warehouseUser._id,
        name: warehouseUser.name,
        phone: warehouseUser.phone,
        image: warehouseUser.image,
      },
    };
  }
  throw new ClientError(`cannot deliver to ${city}`, `ne peut pas livrer à ${city}`);
};

export const getOrderProblemMessage = (): string => {
  const messageOptions = [
    "matayjawbch",
    "makayjawboch",
    "makayjawbch walo",
    "majawbonich",
    "makijawbsh",
    "majawbch",
    "walo makayjawbch",
    "makayjawbch ☎️",
    "majawbch ☎️",
    "kansoni ou walo 📞",
    "makayjawbch 📞",
    "makijawboch",
    "majawbch, khlit message f whatsapp",
    "kan3ayet ou makayjawbch",
    "kansoni ou walo",
    "kan3ayet ou walo",
    "kantasel ou walo",
    "hada tafi telephone",
    "Injoignable",
    "injoinable",
    "Injoignable ☎️",
    "Injoignable 📞",
    "Katshedni boite vocale",
    "chdatni boite vocale",
    "Client injoinable",
    "kan3awd nsoni ou walo",
    "sonit ch7al mn mra, Injoignable",
    "Khoya hada makayjawbch",
    "Makayjawbch",
    "INJ",
    "INJ, sift message",
    "hada INJ",
    "shdtni boite vocale",
    "Majawbnich",
  ];
  const randomIndex = Math.floor(Math.random() * messageOptions.length);
  const text = messageOptions[randomIndex];
  if (!text) return getOrderProblemMessage();
  return text;
};

export const validateSetOrderDeliverer = async (deliverer_id: string, order: IOrder, session: ClientSession) => {
  const warehouses = await getCityWarehouses(order.target.city);
  const deliverer = await User.findOne({
    _id: deliverer_id,
    role: "deliverer",
    "deliverer.warehouse._id": { $in: warehouses.map(wh => wh._id) },
  }).lean();
  if (deliverer?.role !== "deliverer")
    throw new ClientError(
      `Deliverer ${deliverer_id} not found in warehouse`,
      `le livreur ${deliverer_id} n'est pas dans le depot`
    );

  // ==> No need to reserve. Let him be assigned without the items  <=== //
  // // get items that are reserved for this order that aren't with the deliverer
  // const reservedItemsNotWithDeliverer = await Item.find({
  //   "reserved_order._id": order._id,
  //   "deliverer._id": { $ne: deliverer_id },
  //   "warehouse._id": warehouse._id,
  //   status: { $ne: "available" },
  // });

  // // if all the items are with the deliverer then its ok just exit
  // if (!reservedItemsNotWithDeliverer.length) return await getListDeliverer(deliverer);

  // const productIds = order.products.map(prod => prod.product._id);

  // // if there are some reserved items that the deliverer doesnt have, get all his + warehouse items that aren't reserved
  // let compatibleItems = await Item.find({
  //   "product._id": { $in: productIds },
  //   "warehouse._id": warehouse._id,
  //   reserved_order: { $exists: false },
  //   reserved_transfser: { $exists: false },
  //   $or: [{ status: "available" }, { status: "with deliverer", "deliverer._id": deliverer_id }],
  // });

  // // list of items that are reserved for this order but are with another deliverer that couldn't be swapped with one item that's available to the deliverer.
  // let unswitchableItems = [...reservedItemsNotWithDeliverer];

  // for (let i = 0; i < reservedItemsNotWithDeliverer.length; i++) {
  //   const currentItem = reservedItemsNotWithDeliverer[i];
  //   if (!currentItem) continue;

  //   // will not happen, changed the db filter
  //   // if (currentItem.status === "available") {
  //   //   unswitchableItems = unswitchableItems.filter((it) => it._id !== currentItem._id);
  //   //   continue;
  //   // }

  //   const matchItem = (() => {
  //     // find a swappable item thats already with the deliverer
  //     const itemWithDeliverer = compatibleItems.find(
  //       item => item.status === "with deliverer" && item.product._id === currentItem.product._id
  //     );

  //     // find a swappable item that's with the warehouse
  //     const itemsWithWarehouse = compatibleItems.find(
  //       item => item.status === "available" && item.product._id === currentItem.product._id
  //     );
  //     return itemWithDeliverer || itemsWithWarehouse;
  //   })();

  //   // if there's an item that can be swapped
  //   if (matchItem) {
  //     // remove the current item from unswitchable items array
  //     unswitchableItems = unswitchableItems.filter(it => it._id !== currentItem._id);

  //     // if both the reserved item and the swappable item are with warehouse just continue, no need to swap
  //     if (matchItem.status === "available") continue;
  //     compatibleItems = compatibleItems.filter(it => it._id !== matchItem._id);

  //     [matchItem.reserved_order, currentItem.reserved_order] = [currentItem.reserved_order, matchItem.reserved_order];
  //     await currentItem.save({ session });
  //     await matchItem.save({ session });
  //   }
  // }

  // if (unswitchableItems.length > 0) {
  //   throw new ClientError(
  //     `Cannot select deliverer, Not enough items`,
  //     `Impossible de sélectionner le livreur, pas assez d'articles`
  //   );
  // }

  return await getListDeliverer(deliverer);
};

const freeOrderProducts = async (
  for_order_id: string,
  target_city: string,
  missingProducts: { product_id: string; quantity: number }[],
  user: reqUser,
  session: ClientSession
): Promise<string | undefined> => {
  const productsQuery = missingProducts.map(({ product_id, quantity }) => ({
    products: { $elemMatch: { "product._id": product_id, quantity: { $gte: quantity } } },
  }));

  const freeableOrder = await Order.findOne(
    { _id: { $ne: for_order_id }, status: "pending", "target.city": target_city, $and: productsQuery },
    "products"
  ).lean();

  if (!freeableOrder) return;

  const editedOrder = await editOrder(freeableOrder._id, { status: "draft" }, user, session, {
    event: "resent to draft; another order prioritized",
    related: `order ${for_order_id}`,
  });

  await editedOrder.save({ session });

  return freeableOrder._id;
};

async function getOrderDeliverers(warehouse_id: string) {
  const users = await User.find(
    { role: "deliverer", "deliverer.options.orders": true, active: true, "deliverer.warehouse._id": warehouse_id },
    "_id"
  ).lean();
  return users.map(u => u._id);
}

async function getReservedOrderItems(order_id: string): Promise<ListItem[]> {
  return await Item.find({ "reserved_order._id": order_id }, "product._id").lean();
}

export async function cityChangeRequiresReserve(old_city: string, new_city: string) {
  const sameWarehouse = await User.exists({
    role: "warehouse",
    "warehouse.working_cities": { $all: [old_city, new_city] },
    isMainUser: true,
    active: true,
    deleted: { $ne: true },
  });

  return !sameWarehouse;
}

const DUPLICATE_TARGET_CONFIRM_TEXT = "duplicate_target";
export const validateTargetPhone = async (client_id: string, target_phone: string, confirm_text?: string) => {
  if (confirm_text === DUPLICATE_TARGET_CONFIRM_TEXT) return;

  // const last_hour = Date.now() - 1000 * 60 * 60;
  const last_3_days = Date.now() - 1000 * 60 * 60 * 24 * 3;

  const exists = await Order.exists({
    "client._id": client_id,
    "target.phone": target_phone,
    status: { $ne: "cancelled" },
    "timestamps.created": { $gte: last_3_days },
    deleted: { $ne: true },
  });
  if (!exists) return;

  throw new PromptError(
    `phone ${target_phone} previously used`,
    `telephone ${target_phone} été deja utilisé`,
    DUPLICATE_TARGET_CONFIRM_TEXT
  );
};

export async function unlockOrderItems(order_id: string, user: reqUser, session: ClientSession) {
  const items: IItem[] = await Item.find({ "locked_order._id": order_id }).lean();

  // delete awaiting pickup orders
  const deletableItems = items.filter(it => it.status === "awaiting pickup").map(it => it._id);
  await Item.deleteMany({ _id: { $in: deletableItems } }, { session });

  // unlock items locked that are in main warehouse
  const itemsInWarehouse = items.filter(it => it.warehouse?.main).map(it => it._id);
  await Item.updateMany({ _id: { $in: itemsInWarehouse } }, { $unset: { locked_order: "" } }, { session });

  // return items to track;
  const trackableItems = items
    .filter(it => it.status !== "awaiting pickup")
    .map(it => ({ _id: it._id, status: it.status, isHome: it.warehouse!.main }));

  return trackableItems;
}

export async function isMainCity(city: string) {
  return await User.exists({ role: "warehouse", "warehouse.main": true, "warehouse.working_cities": city });
}

export async function getMainWarehouse() {
  const user = await User.findOne({ role: "warehouse", "warehouse.main": true }, undefined, {
    projection: { "warehouse.city": 1, "warehouse.name": 1, "warehouse.working_cities": 1, "warehouse._id": 1 },
  });

  if (user?.warehouse) {
    return {
      _id: user.warehouse._id,
      city: user.warehouse.city,
      name: user.warehouse.name,
      working_cities: user.warehouse.working_cities,
    };
  }
  throw new Error(`Main warehouse not found`);
}

export async function getAutoDeliverer(warehouse_id: string, city: string) {
  // find deliverer with matching city
  let user = await User.findOne({
    role: "deliverer",
    "deliverer.warehouse._id": warehouse_id,
    "deliverer.options.cities": city,
    active: true,
  });

  // find deliverer with no city preferrence
  if (!user) {
    user = await User.findOne({
      role: "deliverer",
      "deliverer.warehouse._id": warehouse_id,
      "deliverer.options.cities": { $size: 0 },
      active: true,
    });
  }

  // any deliverer
  if (!user) {
    user = await User.findOne({
      role: "deliverer",
      "deliverer.warehouse._id": warehouse_id,
      active: true,
    });
  }
  if (user?.role === "deliverer") return getListDeliverer(user);

  throw new ClientError(
    `No deliverer to assign for warehouse ${warehouse_id}`,
    `Pas de livreur à assigner pour le dépôt ${warehouse_id}`
  );
}

export async function validateReplacingOrder(order_id: string, client_id: string): Promise<IOrder["replacing_order"]> {
  const order = await Order.findOne({ _id: order_id }, "client status replacement_order items");

  if (!order) throw new ClientError(`Order ${order_id} not found`, `Commande ${order_id} introuvable`);

  if (order.client._id !== client_id) throw new ClientError(`Order ${order_id} not found.`, `Commande ${order_id} introuvable.`);

  if (order.status !== "fulfilled") throw new ClientError(`Order ${order_id} not delivered`, `Commande ${order_id} pas livré`);

  if (order.replacement_order)
    throw new ClientError(`Order ${order_id} has already been replaced`, `Commande ${order_id} a déja été remplacé`);

  return { _id: order_id, item_ids: order.items.map(it => it._id) };
}

export async function handleReplacedOrder(
  args: { replacing_order_id: string; replacement_order_id: string },
  session: ClientSession,
  user: reqUser
) {
  const replacing_order = await Order.findOne(
    { _id: args.replacing_order_id },
    "status items locked_items replacement_order events warehouse"
  );

  if (!replacing_order) return; // fail silently
  if (replacing_order.status !== "fulfilled") return; // fail silently
  if (replacing_order.replacement_order) return; // fail silently

  replacing_order.replacement_order = { _id: args.replacement_order_id };
  replacing_order.locked_items = true;
  replacing_order.events?.push(
    createEvent(user, `Order replaced with ${args.replacement_order_id}`, `Commande remplacé par ${args.replacing_order_id}`)
  );

  await replacing_order.save({ session });

  await Item.updateMany(
    { status: "delivered", "order._id": replacing_order._id },
    {
      $set: {
        status: "available",
        replacement_order: { _id: args.replacement_order_id },
        locked_order: { _id: replacing_order._id },
        warehouse: await getListWarehouse(replacing_order.warehouse!._id),
      },
      $push: {
        events: createEvent(user, "Item replaced", "Commande remplacée"),
      },
    },
    { session }
  );
}

export async function handleTrackedItems(item_ids: string[], order_id: string, session: ClientSession) {
  const { ok, n, nModified } = await Order.updateMany(
    { _id: { $ne: order_id }, tracked_items: { $elemMatch: { _id: { $in: item_ids } } } },
    { $set: { "tracked_items.$[elem].newOrder": order_id } },
    { session, arrayFilters: [{ "elem._id": { $in: item_ids } }] }
  );

  if (!ok) return; // fail silently?
}
