import Order from "@models/Order";
import Pickup from "@models/Pickup";
import Transfer from "@models/Transfer";
import Product from "@models/Product";
import User from "@models/User";
import Item from "@models/Item";
import Container from "@models/Container";
import Cycle from "@models/Cycle";
import { processCyclesFilter } from "@modulesA/cycles/utils/processing";

export const findAllCollections = async (query: string, collections: string) => {
  function include(collection: string) {
    if (!collections) return true;
    return collections.includes(collection);
  }

  const regex = new RegExp(query, "");
  const results = [];

  const limit = (() => {
    if (query.length < 6) {
      return query.length + 1;
    }
    return 7;
  })();

  if (include("orders")) {
    const orders = await Order.find({
      $or: [
        { _id: regex },
        { "target.city": regex },
        { "target.phone": regex },
        { "client._id": regex },
        { "products.product._id": regex },
        { "deliverer._id": regex },
      ],
    })
      .limit(limit)
      .lean();

    results.push(...orders);
  }

  if (include("pickups")) {
    const pickups = await Pickup.find({
      $or: [
        { _id: regex },
        { "target.city": regex },
        { "target.phone": regex },
        { "client._id": regex },
        { "products.product._id": regex },
        { "deliverer._id": regex },
      ],
    })
      .limit(limit)
      .lean();

    results.push(...pickups);
  }

  if (include("transfers")) {
    const transfers = await Transfer.find({
      $or: [
        { _id: regex },
        { from_city: regex },
        { to_city: regex },
        { "warehouse._id": regex },
        { "client._id": regex },
        { "products.product._id": regex },
      ],
    })
      .limit(limit)
      .lean();
    results.push(...transfers);
  }

  if (include("products")) {
    const products = await Product.find({
      $or: [{ _id: regex }, { name: regex }, { "client._id": regex }, { "client.brand.name": regex }],
    })
      .limit(limit)
      .lean();

    results.push(...products);
  }

  if (include("containers")) {
    const containers = await Container.find({
      $or: [{ _id: regex }, { "from_warehouse._id": regex }, { "to_warehouse._id": regex }],
    })
      .limit(limit)
      .lean();

    results.push(...containers);
  }

  if (include("users")) {
    const users = await User.find({
      $or: [{ _id: regex }, { name: regex }, { phone: regex }],
    })
      .limit(limit)
      .lean();

    results.push(...users);
  }

  if (include("items")) {
    const items = await Item.find({ $or: [{ _id: regex }] })
      .limit(limit)
      .lean();
    results.push(...items);
  }

  if (include("cycles")) {
    const cycles = await Cycle.find({
      $or: [
        { _id: regex },
        { "cycle.to.client._id": regex },
        { "cycle.to.warehouse._id": regex },
        { "cycle.from.warehouse._id": regex },
        { "cycle.from.deliverer._id": regex },
      ],
    })
      .limit(limit)
      .lean();
    results.push(...cycles);
  }
  return results;
};
