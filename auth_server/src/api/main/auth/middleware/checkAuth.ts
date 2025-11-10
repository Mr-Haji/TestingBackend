import { ACCESS_COOKIE } from "@config/linked/constants";
import { handler } from "@defs/request";
import ApiKey from "../../../../config/linked/models/ApiKey";
import { getUserState } from "../services/getUserState";
import { getReqUser, isJWT } from "../utils/misc";

export const checkAuth: handler = async (req, res, next) => {
  req.purpose = "Verify User Access";
  const session_cookie = req.cookies[ACCESS_COOKIE];
  const session_id = !isJWT(session_cookie) ? session_cookie : null;

  const api_key = req.headers["authorization"]?.split(" ")?.[1]; // format: Bearer xasdasd

  if (!session_id && !api_key) return next();

  const info = {
    device: req.headers["user-agent"] || "n",
    ip: req.ip,
  };

  const user = await getUserState(session_id, api_key, info);
  if (user) {
    if (user.role === "client" && req.tenant?._id !== user.client.tenant?._id) return next();
    req.user = user;
  }

  return next();
};
