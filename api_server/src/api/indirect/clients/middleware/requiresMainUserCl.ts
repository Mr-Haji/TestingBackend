import { handler } from "@defs/request";
import { ensureUser } from "@config/utils/misc";
import PermissionError from "@linked/errors/PermissionError";

export const requiresMainUserCl: handler = async (req, res, next) => {
  req.purpose = "Access Orders";
  const user = ensureUser(req.user);

  // @ts-ignore
  if (user.isMainUser) return next();
  throw new PermissionError("Cannot access this resource");
};
