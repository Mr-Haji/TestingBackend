import ClientError from "@linked/errors/ClientError";
import { reqUser } from "@defs/request";
import { editItem } from "@modulesA/items/services/editItem";
import { editOrder } from "@modulesA/orders/services/editOrder";
import { startSession } from "mongoose";
import { IOrder } from "../../../../config/linked/types/order";

export const takeItems = async (deliverer: reqUser, items: string[]) => {
  const session = await startSession();
  session.startTransaction();
  try {
    for (const id of items) {
      await editItem(id, { status: "with deliverer" }, deliverer, session, {});
    }
    await session.commitTransaction();
  } catch (error: any) {
    // prettier-ignore
    try { await session.abortTransaction(); } catch (error) {console.log(error);}
    console.log("Error taking items", error);
    throw new ClientError(
      `Failed to take items needed [${error.en || error.message}]`,
      `Impossible de prendre les articles nécessaires (${error.fr || error.message})`
    );
  } finally {
    session.endSession();
  }
};

// skipping middleware either way
// export const setAppropriateOrderZone = async (deliverer: reqUser, user: reqUser, order_id: string) => {
//   const session = await startSession();
//   session.startTransaction();
//   const okZone = (() => {
//   return ""
//   })()
//   try {
//     await editOrder(order_id, { target: { zone: okZone } }, user, session);
//     await session.commitTransaction();
//   } catch (error) {
//         // prettier-ignore
// try {
//   await session.abortTransaction();
// } catch (error) {
//   console.log(error);
// }
//     console.log(`failed to set order in zone;`, error);
//     throw new ClientError(`Failed edit order zone [${error.message}]`, `Impossible de modifier la zone de la commande (${error.message})`);
//   } finally {
//     session.endSession();
//   }
// };

// export const startDelivery = async (deliverer: reqUser, order_id: string) => {
//   const session = await startSession();
//   session.startTransaction();
//   try {
//     await editOrder(order_id, { status: "in progress" }, deliverer, session);
//     await session.commitTransaction();
//   } catch (error: any) {
//     // prettier-ignore
//     try { await session.abortTransaction(); } catch (error) {console.log(error);}
//     console.log(`failed to set order in progress; deliverer ${deliverer._id}, order: ${order_id}`, error);
//     throw new ClientError(
//       `Failed to start order [${error.en || error.message}]`,
//       `Impossible de lancer la commande (${error.fr || error.message})`
//     );
//   } finally {
//     session.endSession();
//   }
// };

// export const fulfillDelivery = async (deliverer: reqUser, order_id: string, items: string[]) => {
//   const session = await startSession();
//   session.startTransaction();
//   try {
//     await editOrder(order_id, { status: "fulfilled", items }, deliverer, session);
//     await session.commitTransaction();
//   } catch (error: any) {
//     // prettier-ignore
//     try { await session.abortTransaction(); } catch (error) {console.log(error);}
//     console.log(
//       `failed to set order fulfilled; deliverer ${deliverer._id}, order: ${order_id} items: ${items.join(", ")}`,
//       error
//     );
//     throw new ClientError(
//       `Failed to fulfill order [${error.en || error.message}]`,
//       `Impossible de terminer la commande (${error.fr || error.message})`
//     );
//   } finally {
//     session.endSession();
//   }
// };

// export const refuseDelivery = async (deliverer: reqUser, order_id: string) => {
//   const session = await startSession();
//   session.startTransaction();
//   try {
//     await editOrder(order_id, { status: "refused" }, deliverer, session);
//     await session.commitTransaction();
//   } catch (error: any) {
//     // prettier-ignore
//     try { await session.abortTransaction(); } catch (error) {console.log(error);}
//     console.log(`failed to set order refused; deliverer ${deliverer._id}, order: ${order_id}`, error);
//     throw new ClientError(
//       `Failed to refuse order (${error.en || error.message})`,
//       `Impossible de refuser la commande (${error.fr || error.message})`
//     );
//   } finally {
//     session.endSession();
//   }
// };

export const editOrderAsDeliverer = async (deliverer: reqUser, order_id: string, changes: Partial<IOrder>) => {
  const session = await startSession();
  session.startTransaction();
  try {
    await editOrder(order_id, changes, deliverer, session);
    await session.commitTransaction();
  } catch (error: any) {
    // prettier-ignore
    try { await session.abortTransaction(); } catch (error) {console.log(error);}
    console.log(`failed to edit order problem; deliverer ${deliverer._id}, order: ${order_id}`, error);
    throw new ClientError(
      `Failed to edit order (${error.en || error.message})`,
      `Impossible de modifier la commande (${error.fr || error.message})`
    );
  } finally {
    session.endSession();
  }
};
