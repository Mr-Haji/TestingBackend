import { startSession } from "mongoose";
import { IOrder } from "../linked/types/order";
import { editOrder } from "../../api/main/orders/services/editOrder";
import Order from "../linked/models/Order";
import { editTransfer } from "../../api/main/transfers/services/editTransfer";
import { getWarehouseData } from "@config/cache/warehouse";
import { getSideEffectsBot } from "@config/utils/misc";
import { itemAvailableArgs, transferItemArgs } from "../linked/types/effects";

export async function handleItemAvailable({ item_id, product_id, warehouse_id }: itemAvailableArgs) {
  const bot = await getSideEffectsBot();

  const warehouse_data = await getWarehouseData(warehouse_id);
  if (!warehouse_data) {
    console.log(`CRITICAL warehouse ${warehouse_id} not found`);
    return;
  }

  const orders: IOrder[] = await Order.find(
    {
      $or: [{ status: "awaiting transfer" }, { status: "awaiting pickup" }], // can look at previous_state.deliverer etc and look at priority
      "products.product._id": product_id,
      "target.city": { $in: warehouse_data.working_cities },
    },
    "_id status"
  ).lean();

  if (warehouse_data.main) {
    const moreAwaitingOrders: IOrder[] = await Order.find(
      {
        _id: { $nin: orders.map(order => order._id) },
        $or: [{ status: "awaiting pickup" }],
        "products.product._id": product_id,
      },
      "_id status"
    ).lean();
    orders.push(...moreAwaitingOrders);
  }

  const session = await startSession();
  try {
    for (const { _id, status } of orders) {
      session.startTransaction();
      const order = await editOrder(_id, { status: "pending" }, bot, session, {
        event: "Item Available",
        related: `item ${item_id}`,
      });

      if (order.status === "pending") {
        await order.save({ session });
        await session.commitTransaction();
        continue;
      }

      if (status === "awaiting pickup" && order.status === "awaiting transfer") {
        await order.save({ session });
        await session.commitTransaction();
        continue;
      }

      await session.abortTransaction();
      continue;
    }
  } catch (err) {
    console.log(`failed to handle side effect of scanned item `, err);
    // prettier-ignore
    try { await session.abortTransaction(); } catch (error) {console.log(error);}
  } finally {
    session.endSession();
  }
}

export async function handleTransferItemScanned({ transfer_id, item_id }: transferItemArgs, retriesLeft = 3): Promise<void> {
  console.log("ignoring scanned transfer effect...");
  // const bot = await getSideEffectsBot();
  // let requiresRetry = false;
  // const session = await startSession();
  // try {
  //   session.startTransaction();

  //   const transf = await editTransfer(transfer_id, { status: "fulfilled" }, bot, session, {
  //     event: "Item Scanned",
  //     related: `item ${item_id}`,
  //   });
  //   await transf.save({ session });

  //   await session.commitTransaction();
  // } catch (err) {
  //   console.log(`failed to handle side effect of scanned transfer item `, err);
  //   // prettier-ignore
  //   try { await session.abortTransaction(); } catch (error) {console.log(error);}
  //   //
  //   if ((err as any).message.includes("MongoError: WriteConflict")) requiresRetry = true;
  // } finally {
  //   session.endSession();
  // }

  // if (requiresRetry && retriesLeft > 0) return handleTransferItemScanned({ transfer_id, item_id }, retriesLeft - 1);
}

// export async function handleUnreservedItems(filter: FilterQuery<IItem>) {
//     const items = await Item.find(filter, "product._id warehouse._id");
//     for (const item of items) {
//       await handleItemAvailable({ item_id: item._id, product_id: item.product._id, warehouse_id: item.warehouse!._id });
//     }
//   }
