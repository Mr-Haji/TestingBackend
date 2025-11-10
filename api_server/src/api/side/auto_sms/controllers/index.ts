import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";
import { handler } from "@defs/request";
import { getAutoSms } from "../services/getAutoSms";
import { createAutoSms } from "../services/createAutoSms";
import { editAutoSms } from "../services/editAutoSms";
import { delAutoSms } from "../services/delAutoSms";

export const getAutoSmsController: handler = async (req, res) => {
  req.purpose = "Get Auto Sms";

  const user = ensureUser(req.user);

  const autosms = await getAutoSms(req.qFilter, req.qOptions, user);

  const resp = new HttpSuccess({ data: autosms }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const createAutoSmsController: handler = async (req, res) => {
  req.purpose = "Create Auto Sms";
  const data = req.body;
  const user = ensureUser(req.user);

  const autoSms = await createAutoSms(data, user);

  const resp = new HttpSuccess({ data: autoSms }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const editAutoSmsController: handler = async (req, res) => {
  req.purpose = "Edit Auto Sms";
  const id = req.params.id;
  const data = req.body;

  const autoSms = await editAutoSms(id, data);

  const resp = new HttpSuccess({ data: autoSms }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const delAutoSmsController: handler = async (req, res) => {
  req.purpose = "Delete Auto Sms";
  const id = req.params.id;

  const autoSms = await delAutoSms(id);

  const resp = new HttpSuccess({ data: autoSms }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
