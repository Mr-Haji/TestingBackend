import PermissionError from "@linked/errors/PermissionError";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";

export const requiresOptionCy: handler = async (req, res, next) => {
  req.purpose = "Access Cycles";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();
  if (user.role === "followup") return next();
  if (user.role === "warehouse") return next();
  if (user.role === "deliverer") return next();
  if (user.role === "payman") return next();

  if (user.role === "client") {
    if (user.isMainUser) return next();
    if (user.team_options?.cycles) return next();
  }

  throw new PermissionError("Access unauthorized");
};
