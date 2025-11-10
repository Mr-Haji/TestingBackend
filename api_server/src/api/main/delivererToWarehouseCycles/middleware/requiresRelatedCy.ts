import PermissionError from "@linked/errors/PermissionError";
import { ensureUser } from "@config/utils/misc";

import Cycle from "@models/Cycle";
import { handler } from "@defs/request";

export const requiresRelatedCy: handler = async (req, res, next) => {
  req.purpose = "Access Cycle";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();

  if (user.role === "warehouse") {
    const isRelated = await Cycle.exists({
      _id: req.params.id,
      $or: [{ "from.warehouse._id": user.warehouse._id }, { "to.warehouse._id": user.warehouse._id }],
    });
    if (isRelated) return next();
  }

  throw new PermissionError("Access unauthorized");
};
