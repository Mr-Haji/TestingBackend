import { ensureUser } from "@config/utils/misc";
import { getCached } from "@config/utils/redis";
import { handler } from "@defs/request";

const getKey = (id: string) => `${id}_LAST_UPLOAD`;
export const usesThrottle: handler = async (req, res, next) => {
  // const user = ensureUser(req.user);
  // const last_uploaded = await getCached(getKey(user._id));
  return next();
};
