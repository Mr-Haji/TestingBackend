import PermissionError from "@linked/errors/PermissionError";
import { ensureUser } from "@config/utils/misc";

import Item from "@models/Item";
import { handler } from "@defs/request";

export const requiresOwnerIT: handler = async (req, res, next) => {
  req.purpose = "Access Item";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();

  if (user.role === "client") {
    const isOwner = await Item.exists({
      _id: req.params.id,
      "client._id": user.client._id,
    });
    if (isOwner) return next();
  }

  throw new PermissionError("Cannot access this resource");
};
