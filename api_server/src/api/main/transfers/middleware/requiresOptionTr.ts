import { handler } from "@defs/request";

import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";
import PermissionError from "@linked/errors/PermissionError";

export const requiresOptionTr: handler = async (req, res, next) => {
  req.purpose = "Access Orders";
  const user = ensureUser(req.user);

  if (user.role === "admin") return next();
  if (user.role === "followup") return next();
  if (user.role === "warehouse") return next();

  if (user.role === "client") {
    if (user.isMainUser) return next();
    if (user.team_options?.transfers) return next();
  }

  throw new PermissionError("Cannot access this resource");
};
