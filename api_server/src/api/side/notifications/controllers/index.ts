import { handler } from "@defs/request";
import HttpSuccess from "@linked/http/HttpSuccess";
import { getNotifications } from "../services/getNotifications";
import { ensureUser } from "@config/utils/misc";
import { editNotifications } from "../services/editNotifications";

export const getNotificationsController: handler = async (req, res) => {
  req.purpose = "Get Notifications";
  const user = ensureUser(req.user);
  const notifications = await getNotifications(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: notifications }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const editNotificationsController: handler = async (req, res) => {
  req.purpose = "Edit Notifications";

  const user = ensureUser(req.user);
  const data = req.body;

  const results = await editNotifications(data, user);

  const resp = new HttpSuccess({ data: results }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};
