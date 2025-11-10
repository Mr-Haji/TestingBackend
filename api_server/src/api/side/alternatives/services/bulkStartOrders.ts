import assert from "assert";
import { startSession } from "mongoose";
import { reqUser } from "../../../../config/linked/types/request";
import { editOrder } from "../../../main/orders/services/editOrder";
import { getDeliverableOrders } from "../utils/bulk";

export const bulkStartOrders = async (user: reqUser) => {
  assert(user.role === "deliverer");
  const deliverableOrderIds = await getDeliverableOrders(user);

  const succeeded: string[] = [];

  for (const id of deliverableOrderIds) {
    const session = await startSession();
    session.startTransaction();
    try {
      const order = await editOrder(id, { status: "in progress" }, user, session);
      if (order.status !== "in progress") throw new Error(`bulk in progress item ${order._id} no success.`);
      succeeded.push(id);
      await session.commitTransaction();
    } catch (err: any) {
      // prettier-ignore
      try { await session.abortTransaction(); } catch (error) {console.log(error);}
    } finally {
      session.endSession();
    }
  }

  console.log(
    `deliverable orders came out: ${deliverableOrderIds.join(", ")}, while succeeded orders came out ${succeeded.join(", ")}`
  );
  return succeeded;
};
