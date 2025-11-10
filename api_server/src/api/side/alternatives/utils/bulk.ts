import assert from "assert";
import { getWarehouseData } from "../../../../config/cache/warehouse";
import Item from "../../../../config/linked/models/Item";
import Order from "../../../../config/linked/models/Order";
import { IItem } from "../../../../config/linked/types/item";
import { reqUser } from "../../../../config/linked/types/request";

export const getDeliverableOrders = async (user: reqUser) => {
  assert(user.role === "deliverer");
  const warehouse = await getWarehouseData(user.deliverer.warehouse._id);
  if (!warehouse) throw new Error(`deliverer ${user._id} warehouse ${user.deliverer.warehouse._id} not found`);

  // pending orders that deliverer could start
  const pendingOrders = await Order.find(
    {
      status: "pending",
      "target.city": { $in: warehouse.working_cities },
      "deliverer._id": user._id,
      // $or: [{ deliverer: { $exists: false } }, { "deliverer._id": user._id }],
    },
    "products"
  ).lean();

  // items the deliverer has that he could use for order
  const delivererItems: IItem[] = await Item.find(
    {
      status: "with deliverer",
      "deliverer._id": user._id,
      "product._id": { $in: pendingOrders.map(order => order.products.map(product => product.product._id)).flat() },
    },
    "product"
  ).lean();

  // id of orders where deliverer has enough items
  const deliverableOrders: string[] = [];

  for (const { _id, products } of pendingOrders) {
    const okProducts: boolean[] = products.map(({ product, quantity }) => {
      const matchingItemsCount = delivererItems.filter(it => it.product._id === product._id).length;
      return matchingItemsCount >= quantity;
    });
    // has a product without the necessary items
    if (okProducts.includes(false)) continue;
    deliverableOrders.push(_id);
  }

  return deliverableOrders;
};
