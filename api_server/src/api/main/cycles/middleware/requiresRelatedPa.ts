import PermissionError from "@linked/errors/PermissionError";
import { ensureUser } from "@config/utils/misc";

import Cycle from "@models/Cycle";
import { handler } from "@defs/request";

export const requiresRelatedPa: handler = async (req, res, next) => {
  req.purpose = "Access Payment";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();
  if (user.role === "payman") return next();

  if (user.role === "deliverer") {
    const isRelated = await Cycle.exists({
      $or: [{ "from.deliverer._id": user._id }, { "to.deliverer._id": user._id }],
      "payments._id": req.params.id,
    });
    if (isRelated) return next();
  }

  if (user.role === "warehouse") {
    const isRelated = await Cycle.exists({
      $or: [{ "from.warehouse._id": user.warehouse._id }, { "to.warehouse._id": user.warehouse._id }],
      "payments._id": req.params.id,
    });
    if (isRelated) return next();
  }

  if (user.role === "client") {
    const isRelated = await Cycle.exists({
      "to.client_id": user.client._id,
      "payments._id": req.params.id,
    });
    if (isRelated) return next();
  }

  throw new PermissionError("Access unauthorized");
};
