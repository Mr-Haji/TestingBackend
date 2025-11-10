import PermissionError from "@linked/errors/PermissionError";
import { ensureUser } from "@config/utils/misc";
import { handler } from "@defs/request";
import AutoSMS from "../../../../config/linked/models/AutoSMS";

export const requiresOwnerAuSms: handler = async (req, res, next) => {
  req.purpose = "Access Auto Sms";

  const user = ensureUser(req.user);

  if (user.role === "admin") return next();
  if (user.role === "followup") return next();

  if (user.role === "client") {
    const isOwner = await AutoSMS.exists({
      _id: req.params.id,
      "client._id": user.client._id,
    });

    if (isOwner) return next();
  }

  throw new PermissionError("Access unauthorized");
};
