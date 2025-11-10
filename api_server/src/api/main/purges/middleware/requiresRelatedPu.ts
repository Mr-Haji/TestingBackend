import { ensureUser } from "@config/utils/misc";

import Purge from "@models/Purge";
import { handler } from "@defs/request";
import PermissionError from "@config/linked/errors/PermissionError";
import { getWarehouseByUserIds } from "../utils";

export const requiresRelatedPu: handler = async (req, res, next) => {
  req.purpose = "Access Purge";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();

  if (user.role === "followup") {
    
    const filter: { _id: string; "warehouse._id"?: { $in: string[] } } = { _id: req.params.id };
    
    if (user.followup.options.warehouses && user.followup.options.warehouses.length > 0) {
      const warehouseIds = await getWarehouseByUserIds(user.followup.options.warehouses);
      filter["warehouse._id"] = { $in: warehouseIds.filter((id): id is string => id !== undefined) };
    }
    
    const isRelated = await Purge.exists(filter);

    if (isRelated) return next();
  }

  if (user.role === "warehouse") {
    const isRelated = await Purge.exists({
      _id: req.params.id,
      "warehouse._id": user.warehouse._id,
    });
    if (isRelated) return next();
  }

  if (user.role === "client") {
    const isRelated = await Purge.exists({
      _id: req.params.id,
      "client._id": user.client._id,
    });
    if (isRelated) return next();
  }

  if (user.role === "deliverer") {
    const isRelated = await Purge.exists({
      _id: req.params.id,
      "deliverer._id": user._id,
    });
    if (isRelated) return next();
  }

  throw new PermissionError("Access unauthorized");
};
