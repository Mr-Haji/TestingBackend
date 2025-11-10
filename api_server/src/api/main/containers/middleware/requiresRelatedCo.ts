import PermissionError from "@linked/errors/PermissionError";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import Container from "@models/Container";

export const requiresRelatedCo: handler = async (req, res, next) => {
  req.purpose = "Access Container";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();

  if (user.role === "followup") return next();

  if (user.role === "warehouse") {
    const isRelated = await Container.exists({
      _id: req.params.id,
      $or: [{ "to_warehouse._id": user.warehouse._id }, { "from_warehouse._id": user.warehouse._id }],
    });
    if (isRelated) return next();
  }

  throw new PermissionError("Cannot access this resource");
};
