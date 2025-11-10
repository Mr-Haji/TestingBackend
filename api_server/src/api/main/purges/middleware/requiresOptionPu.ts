import PermissionError from "@linked/errors/PermissionError";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";

export const requiresOptionPu: handler = async (req, res, next) => {
  req.purpose = "Access Purges";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();
  if (user.role === "followup") return next();

  if (user.role === "client") {
    if (user.isMainUser) return next();
    if (user.team_options?.purges) return next();
  }

  if (user.role === "warehouse") {
    if (user.warehouse.main) return next();
    if (user.warehouse.options.returns) return next();
  }

  if (user.role === "deliverer") {
    if (user.deliverer.options.purges) return next();
  }

  throw new PermissionError("Access unauthorized");
};
