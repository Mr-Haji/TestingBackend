import { handler } from "@defs/request";
import { ensureUser } from "@config/utils/misc";
import Order from "@models/Order";
import { FilterQuery } from "mongoose";
import { IOrder } from "@defs/order";
import PermissionError from "@linked/errors/PermissionError";

export const requiresRelatedOr: handler = async (req, res, next) => {
  req.purpose = "Access Order";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();
  if (user.role === "followup") return next();

  if (user.role === "client") {
    const isOwner = await Order.exists({
      _id: req.params.id,
      "client._id": user.client._id,
    });
    if (isOwner) return next();
  }

  if (user.role === "warehouse") {
    const isRelated = await Order.exists({
      _id: req.params.id,
      "warehouse._id": user.warehouse._id,
    });
    if (isRelated) return next();
  }

  if (user.role === "deliverer") {
    const isRelated = await Order.exists({
      _id: req.params.id,
      "deliverer._id": user._id,
    });

    if (isRelated) return next();
  }

  throw new PermissionError(`Cannot access this resource`);
};
