import { reqUser } from "@defs/request";
import { startSession } from "mongoose";
import { validateEditOrders } from "../validation/edit";
import { editOrder } from "./editOrder";

export const editOrders = async (data: any, user: reqUser) => {
  const fields = await validateEditOrders(data);

  const results = [];

  for (const id of fields.orders) {
    const session = await startSession();
    session.startTransaction();
    try {
      const order = await editOrder(id, { status: fields.status }, user, session);
      results.push({ id, status: order.status });
      await session.commitTransaction();
    } catch (err: any) {
      results.push({ id, error: err.message });
      // prettier-ignore
      try { await session.abortTransaction(); } catch (error) {console.log(error);}
    } finally {
      session.endSession();
    }
  }

  return results;
};
