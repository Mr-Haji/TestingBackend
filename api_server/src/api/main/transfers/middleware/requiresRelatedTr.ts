import PermissionError from "@linked/errors/PermissionError";
import { ensureUser } from "@config/utils/misc";

import Transfer from "@models/Transfer";
import { handler } from "@defs/request";

export const requiresRelatedTr: handler = async (req, res, next) => {
  req.purpose = "Access Transfer";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();
  if (user.role === "followup") return next();

  if (user.role === "client") {
    const isOwner = await Transfer.exists({
      _id: req.params.id,
      "client._id": user.client._id,
    });
    if (isOwner) return next();
  }

  if (user.role === "warehouse") {
    // check container?
    const isOwnerOrRelated = await Transfer.exists({
      _id: req.params.id,
      $or: [
        { "warehouse._id": user.warehouse._id },
        {
          warehouse: { $exists: false },
          from_city: { $in: user.warehouse.working_cities },
        },
      ],
    });
    if (isOwnerOrRelated) return next();
  }

  throw new PermissionError("Access unauthorized");
};
