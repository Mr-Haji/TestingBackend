import { reqUser } from "@defs/request";
import ClientError from "../../../../config/linked/errors/ClientError";
import Container from "../../../../config/linked/models/Container";
import Item from "../../../../config/linked/models/Item";
import Transfer from "../../../../config/linked/models/Transfer";
import { IItem } from "../../../../config/linked/types/item";
import { ITransfer } from "../../../../config/linked/types/transfer";
import { filterOutLockedClientOrders, filterOutPrintedOrders } from "../utils";

export const getOrderData = async (
  id: string,
  user: reqUser,
  options?: { noLockedClients?: boolean; noPrintedOrders?: boolean }
) => {
  const container = await Container.findOne({ _id: id }).lean();
  if (!container) throw new ClientError(`Container ${id} not found`, `Conteneur ${id} introuvable`);

  const transfers: ITransfer[] = await Transfer.find({ "container._id": id, order: { $exists: true } }, "order").lean();

  const items: IItem[] = await Item.find({ "events.related": `container ${id}` }, "locked_order transfer").lean();

  let orders: { order_id: string; items: string[] }[] = [];

  for (const item of items) {
    let order_id: string | undefined;
    if (item.locked_order) {
      order_id = item.locked_order._id;
    } else {
      const transfer = transfers.find(tr => tr._id === item.transfer?._id);
      if (!transfer?.order) continue;
      order_id = transfer.order._id;
    }

    if (!order_id) continue;

    let index = orders.findIndex(or => or.order_id === order_id);
    if (index === -1) index = orders.push({ order_id, items: [] }) - 1;

    orders[index].items.push(item._id);
  }

  if (options?.noLockedClients) {
    const notLockedIds = await filterOutLockedClientOrders(orders.map(or => or.order_id));
    orders = orders.filter(or => notLockedIds.includes(or.order_id));
  }

  if (options?.noPrintedOrders) {
    const notPrintedOrders = await filterOutPrintedOrders(
      orders.map(or => or.order_id),
      user._id
    );
    orders = orders.filter(or => notPrintedOrders.includes(or.order_id));
  }

  console.log(options);

  return orders;
};
