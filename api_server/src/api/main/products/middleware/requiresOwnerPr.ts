import PermissionError from "@linked/errors/PermissionError";
import { ensureUser } from "@config/utils/misc";

import Product from "@models/Product";
import { handler } from "@defs/request";

export const requiresOwnerPr: handler = async (req, res, next) => {
  req.purpose = "Access Product";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();

  if (user.role === "client") {
    const isOwner = await Product.exists({
      _id: req.params.id,
      "client._id": user.client._id,
    });
    if (isOwner) return next();
  }

  // cannot access product
  throw new PermissionError("Access unauthorized");
};
