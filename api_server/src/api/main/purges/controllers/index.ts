import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureSession, ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { addPurge } from "../services/addPurge";
import { getPurges } from "../services/getPurges";
import { editPurge } from "../services/editPurge";
import { getPurgeHtml } from "../services/getPurgeHtml";

export const getPurgesController: handler = async (req, res) => {
  req.purpose = "Get Purges";
  const user = ensureUser(req.user);
  const purges = await getPurges(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: purges }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getPurgeController: handler = async (req, res) => {
  req.purpose = "Get Purge";
  const user = ensureUser(req.user);
  const purges = await getPurges({ _id: req.params.id }, { limit: 1 }, user);
  const purge = purges[0];
  const resp = new HttpSuccess({ data: purge }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const addPurgeController: handler = async (req, res) => {
  req.purpose = "Add Purge";
  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const purge = await addPurge(data, user, session);
  const resp = new HttpSuccess({ data: purge }, req.purpose, 201);

  await session.commitTransaction();
  session.endSession();

  res.status(resp.status).json(resp.payload);
};

export const editPurgeController: handler = async (req, res) => {
  req.purpose = "Edit Purge";
  const id = req.params.id;
  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const purge = await editPurge(id, data, user, session);

  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: purge }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};


export const getSummaryController: handler = async (req, res) => {
  req.purpose = "Get Purge Summary HTML";
  const html = await getPurgeHtml(req.query.ids as string[]);
  res.set("Content-Type", "text/html");
  res.send(html);
}