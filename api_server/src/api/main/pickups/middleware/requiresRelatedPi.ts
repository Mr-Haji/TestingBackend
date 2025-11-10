import PermissionError from "@linked/errors/PermissionError";
import { ensureUser } from "@config/utils/misc";

import Pickup from "@models/Pickup";
import { handler } from "@defs/request";

export const requiresRelatedPi: handler = async (req, res, next) => {
  req.purpose = "Access Pickup";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();
  if (user.role === "followup") return next();

  if (user.role === "client") {
    const isOwner = await Pickup.exists({
      _id: req.params.id,
      "client._id": user.client._id,
    });

    if (isOwner) return next();
  }

  if (user.role === "warehouse") {
    if (user.warehouse.main) return next();

    const isWithinRange = await Pickup.exists({
      _id: req.params.id,
      $or: [
        { "warehouse._id": user.warehouse._id },
        {
          "target.city": { $in: user.warehouse.working_cities },
          warehouse: { $exists: false },
        },
      ],
    });
    if (isWithinRange) return next();
  }

  if (user.role === "deliverer") {
    const isWithinRange = await Pickup.exists({ _id: req.params.id, "deliverer._id": user._id });
    if (isWithinRange) return next();
  }
  throw new PermissionError("Access unauthorized");
};
