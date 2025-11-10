import PermissionError from "@linked/errors/PermissionError";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";

export const requiresOptionPi: handler = async (req, res, next) => {
  req.purpose = "Access Pickups";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();
  if (user.role === "followup") return next();

  if (user.role === "client") {
    if (user.isMainUser) return next();
    if (user.team_options?.pickups) return next();
  }

  if (user.role === "deliverer") {
    // make sure option is false if warehouse's is false instead of relying on updated warehouse object in deliverer
    if (user.deliverer.warehouse.main) {
      if (user.deliverer.options.pickups) return next();
    }
    if (user.deliverer.warehouse.options.pickups) {
      if (user.deliverer.options.pickups) return next();
    }
  }

  if (user.role === "warehouse") {
    if (user.warehouse.options.pickups) return next();
    if (user.warehouse.main) return next();
  }

  throw new PermissionError("Access unauthorized");
};
