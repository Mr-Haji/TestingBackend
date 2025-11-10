import { handler } from "@defs/request";

import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";
import PermissionError from "@linked/errors/PermissionError";

export const requiresOptionOr: handler = async (req, res, next) => {
  req.purpose = "Access Orders";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();
  if (user.role === "followup") return next();

  if (user.role === "client") {
    if (user.isMainUser) return next();
    if (user.team_options?.orders) return next();
  }

  if (user.role === "warehouse") {
    if (user.warehouse.options.orders || user.warehouse.main) return next();
  }

  if (user.role === "deliverer") {
    // make sure option is false if warehouse's is false instead of relying on updated warehouse object in deliverer
    if (user.deliverer.warehouse.main || user.deliverer.warehouse.options.orders) {
      if (user.deliverer.options.orders) return next();
    }
  }

  throw new PermissionError("Cannot access this resource");
};
