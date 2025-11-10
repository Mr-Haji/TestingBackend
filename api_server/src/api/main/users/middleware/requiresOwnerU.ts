import { handler } from "@defs/request";
import User from "@models/User";
import PermissionError from "@linked/errors/PermissionError";

export const requiresOwnerU: handler = async (req, res, next) => {
  req.purpose = "Access Route";
  const user = req.user!;

  if (user._id === req.params.id) return next();

  if (user.role === "admin") return next();

  if (user.role === "followup") {
    const isChild = await User.exists({
      _id: req.params.id,
      $or: [
        { role: "client", "client.assigned_followup._id": user.isMainUser ? { $ne: "123" } : user._id },
        { role: "warehouse", isMainUser: true },
      ],
    });

    if (isChild) return next();
  }

  if (user.role === "commercial") {
    const isChild = await User.exists({
      _id: req.params.id,
      role: "client",
      "client.assigned_commercial._id": user.isMainUser ? { $ne: "123" } : user._id,
    });

    if (isChild) return next();
  }

  if (user.role === "warehouse") {
    const isChild = await User.exists({
      _id: req.params.id,
      role: "deliverer",
      "deliverer.warehouse._id": user.warehouse._id,
    });
    if (isChild) return next();
  }

  throw new PermissionError("Access unauthorized");
};
