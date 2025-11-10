import Order from "../../../../config/linked/models/Order";
import Transfer from "../../../../config/linked/models/Transfer";
import { IOrder } from "../../../../config/linked/types/order";
import { ITransfer } from "../../../../config/linked/types/transfer";

export const getDoubleTransfers = async () => {
  const allOrderTransfers: ITransfer[] = await Transfer.find(
    {
      // @ts-ignore
      //   status: { $nin: ["cancelled", "fulfilled"] },
      order: { $exists: true },
    },
    null,
    {
      projection: {
        status: 1,
        order: 1,
        to_city: 1,
        from_city: 1,
        products: 1,
        client: 1,
        items: 1,
        container: 1,
        timestamps: 1,
      },
    }
  ).lean();

  const doubleTransfers: {
    [order_id: string]: {
      order: Pick<IOrder, "_id" | "status" | "target" | "products" | "timestamps">;
      transfers: Array<Pick<ITransfer, "_id" | "status" | "to_city" | "from_city" | "products" | "container" | "timestamps">>;
    };
  } = {};

  for (const currentTransfer of allOrderTransfers) {
    const order_id = currentTransfer.order!._id;

    // already accounted for
    if (doubleTransfers[order_id]) continue;

    const duplicates = allOrderTransfers.filter(
      transfer => transfer._id !== currentTransfer._id && transfer.order!._id === order_id
    );

    if (duplicates.length < 1) continue;

    duplicates.push(currentTransfer);

    doubleTransfers[order_id] = {
      order: await Order.findOne({ _id: order_id }, undefined, {
        projection: { status: 1, target: 1, products: 1, client: 1, timestamps: 1 },
      }).lean()!,
      transfers: duplicates.map(t => ({
        _id: t._id,
        status: t.status,
        to_city: t.to_city,
        from_city: t.from_city,
        products: t.products,
        container: t.container,
        timestamps: t.timestamps,
      })),
    };
  }

  return Object.values(doubleTransfers);
};
