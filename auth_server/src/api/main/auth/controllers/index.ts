import { ACCESS_COOKIE } from "../../../../config/linked/constants";
import HttpSuccess from "../../../../config/linked/http/HttpSuccess";
import { handler } from "../../../../config/linked/types/request";
import { getState } from "../services/getState";
import { getUserState } from "../services/getUserState";
import { login } from "../services/login";
import { logout } from "../services/logout";
import { getCookieOpts } from "@config/utils/misc";
import { endSessions } from "../services/endSessions";
import { endAllSessions } from "../services/endAllSessions";

export const getStateController: handler = async (req, res) => {
  req.purpose = "Get Authed User";
  const user = await getState(req.user!);
  const resp = new HttpSuccess({ data: user }, req.purpose);
  return res.status(resp.status).json(resp.payload);
};

export const loginController: handler = async (req, res) => {
  req.purpose = "Log User In";

  const body = req.body;
  const info = {
    ip: req.ip,
    device: req.headers["user-agent"] || "n",
  };
  const tenant = req.tenant;

  const { session_id, user } = await login(body, info, req.user, tenant);
  const resp = new HttpSuccess({ data: user }, req.purpose);
  return res.status(200).cookie(ACCESS_COOKIE, session_id, getCookieOpts()).json(resp.payload);
};

export const logoutController: handler = async (req, res) => {
  req.purpose = "Log User Out";
  const session_id = req.cookies[ACCESS_COOKIE];
  const resp = new HttpSuccess({}, req.purpose, 202);

  if (!session_id) return res.status(resp.status).json(resp.payload);

  await logout(session_id);

  res.clearCookie(ACCESS_COOKIE, getCookieOpts()).status(resp.status).json(resp.payload);
};

export const getUserStateController: handler = async (req, res) => {
  req.purpose = "Get user state";
  const { session_id, api_key, ip, device } = req.query as { [key: string]: string | undefined };
  const user = await getUserState(session_id, api_key, { ip, device });
  const resp = new HttpSuccess({ data: user }, req.purpose);
  return res.status(resp.status).json(resp.payload);
};

export const endSessionsController: handler = async (req, res) => {
  req.purpose = "End User Sessions";
  const user_ids = await endSessions(req.body);
  const resp = new HttpSuccess({ data: user_ids }, req.purpose);
  return res.status(resp.status).json(resp.payload);
};

export const endAllSessionsController: handler = async (req, res) => {
  req.purpose = "End All Sessions";
  const obj = await endAllSessions();
  const resp = new HttpSuccess({ data: obj }, req.purpose);
  return res.status(resp.status).json(resp.payload);
};
