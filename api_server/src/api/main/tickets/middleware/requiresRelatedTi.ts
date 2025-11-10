import { ensureUser } from "@config/utils/misc";
import { handler } from "@defs/request";
import Ticket from "@models/Ticket";
import PermissionError from "@config/linked/errors/PermissionError";

export const requiresRelatedTi: handler = async (req, res, next) => {
  req.purpose = "Access Ticket";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();
  if (user.role === "followup") {
    const noneOrLinked = await Ticket.exists({
      _id: req.params.id,
      $or: [{ "followup._id": user._id }, { followup: { $exists: false } }],
    });
    if (noneOrLinked) return next();
  }

  if (user.role === "client") {
    const isRelated = await Ticket.exists({
      _id: req.params.id,
      "client._id": user.client._id,
    });
    if (isRelated) return next();
  }
  throw new PermissionError(`Cannot access ticket ${req.params.id}`);
};
