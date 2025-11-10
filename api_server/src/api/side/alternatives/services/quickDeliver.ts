import Order from "@models/Order";
import { getReqUser } from "@modulesB/auth/utils/misc";
import ClientError from "../../../../config/linked/errors/ClientError";
import { takeItems, editOrderAsDeliverer } from "../utils/orders";
import { validateQuickDeliver } from "../validation/order";

export const quickDeliver = async (id: string, data: any) => {
  const order = await Order.findOne({ _id: id }, "status").lean();
  if (!order) throw new ClientError(`Order ${id} not found`, `Commande ${id} introuvable`);

  const fields = await validateQuickDeliver(data, order.status);
  const deliverer = await getReqUser({ _id: fields.deliverer_id });

  if (fields.status === "problem") {
    await editOrderAsDeliverer(deliverer, id, { status: "problem" });
  }

  if (fields.status === "fulfilled") {
    if (order.status !== "in progress") {
      // start delivery
      // await startDelivery(deliverer, id);
      if (fields.items) await takeItems(deliverer, fields.items);
      await editOrderAsDeliverer(deliverer, id, { status: "in progress" });
    }
    // fulfill delivery
    // await fulfillDelivery(deliverer, id, fields.items!);
    // @ts-ignore
    await editOrderAsDeliverer(deliverer, id, { status: "fulfilled", items: fields.items });
  }

  if (fields.status === "refused") {
    if (order.status !== "in progress") {
      // start delivery
      // await startDelivery(deliverer, id);
      if (fields.items) await takeItems(deliverer, fields.items);
      await editOrderAsDeliverer(deliverer, id, { status: "in progress" });
    }
    // refuse delivery
    // await refuseDelivery(deliverer, id);
    // @ts-ignore
    await editOrderAsDeliverer(deliverer, id, { status: "refused" });
  }

  return await Order.findOne({ _id: id }).lean();
};
