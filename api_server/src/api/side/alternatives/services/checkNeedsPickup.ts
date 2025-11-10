import Order from "../../../../config/linked/models/Order";
import Pickup from "../../../../config/linked/models/Pickup";
import { reqUser } from "../../../../config/linked/types/request";

export const checkNeedsPickup = async (user: reqUser) => {
  if (user.role !== "client") return false;

  // does he have an order awaiting pickup
  const awaitingPickupOrder = await Order.findOne({ "client._id": user.client._id, status: "awaiting pickup" }, "_id").lean();

  // if not return false
  if (!awaitingPickupOrder) return false;

  // if he does have an order awaiting pickup, check if he already has a pending or in progress pickup
  const hasRequestedPickup = await Pickup.findOne(
    {
      "client._id": user.client._id,
      // @ts-ignore
      status: { $in: ["pending", "in progress"] },
    },
    "_id"
  ).lean();

  // if he already has a pickup return false
  if (hasRequestedPickup) return false;

  // needs pickup
  return true;
};
