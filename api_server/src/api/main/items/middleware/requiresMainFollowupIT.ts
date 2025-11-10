import PermissionError from "@linked/errors/PermissionError";
import { ensureUser } from "@config/utils/misc";
import { handler } from "@defs/request";

export const requiresMainFollowupIT: handler = async (req, res, next) => {
  req.purpose = "Access Item";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();

  if (user.role === "deliverer") return next();
  if (user.role === "warehouse") return next();
  if (user.role === "followup") {
    // only allow main followup
    if (user.isMainUser) return next();
  }

  throw new PermissionError("Cannot access this resource");
};
