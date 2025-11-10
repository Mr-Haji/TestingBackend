import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureSession, ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { editCycle } from "../services/editCycle";
import { editMass } from "../services/editMass";
import { getCycles } from "../services/getCycles";
import { getMass } from "../services/getMass";
import { getPayments } from "../services/getPayments";
import { addPayment } from "../_payments/services/addPayment";
import { delPayment } from "../_payments/services/delPayment";
import { editPayment } from "../_payments/services/editPayment";
import { getCyclePdf } from "../services/getCyclePdf";
import { getCycleHtml } from "../services/getCycleHtml";
import { getCyclesTotal } from "../services/getCyclesTotal";

export const getCyclesController: handler = async (req, res) => {
  req.purpose = "Get Cycles";
  const user = ensureUser(req.user);
  const cycles = await getCycles(req.qFilter, req.qOptions, user);

  const resp = new HttpSuccess({ data: cycles }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getCycleController: handler = async (req, res) => {
  req.purpose = "Get Cycle";
  const user = ensureUser(req.user);
  const cycles = await getCycles({ _id: req.params.id }, { ...req.qOptions, limit: 1 }, user);
  const cycle = cycles[0];

  const resp = new HttpSuccess({ data: cycle }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const editCycleController: handler = async (req, res) => {
  req.purpose = "Edit Cycle";
  const id = req.params.id;
  const body = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const cycle = await editCycle(id, body, user, session);

  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ cycle }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const addPaymentController: handler = async (req, res) => {
  req.purpose = "Add Payment";

  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const payment = await addPayment(data, user, session);

  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: payment }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const editPaymentController: handler = async (req, res) => {
  req.purpose = "Edit Payment";

  const id = req.params.id;
  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const payment = await editPayment(id, data, user, session);

  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: payment }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const getMassController: handler = async (req, res) => {
  req.purpose = "Get Mass Cycles";
  const mass = await getMass();

  const resp = new HttpSuccess({ data: mass }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const editMassController: handler = async (req, res) => {
  req.purpose = "Edit Many Cycles";
  const data = req.body;
  const user = ensureUser(req.user);

  const mass = await editMass(data, user);

  const resp = new HttpSuccess({ data: mass }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const getPaymentsController: handler = async (req, res) => {
  req.purpose = "Get Cycle Payments";

  const payments = await getPayments(req.params.id, req.qOptions);

  const resp = new HttpSuccess({ data: payments }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const delPaymentController: handler = async (req, res) => {
  req.purpose = "Delete Payment";
  const id = req.params.id;
  const user = ensureUser(req.user);
  const payment = await delPayment(id, user);

  const resp = new HttpSuccess({ data: payment }, req.purpose);

  res.status(resp.status).json(resp.payload);
};

export const getPdfCycleController: handler = async (req, res) => {
  req.purpose = "Get Cycle PDF";
  const buffer = await getCyclePdf(req.params.id);
  res.set("Content-Type", "application/pdf");
  res.send(buffer);
};

export const getHtmlCycleController: handler = async (req, res) => {
  req.purpose = "Get Cycle HTML";
  const html = await getCycleHtml(req.params.id);
  res.set("Content-Type", "text/html");
  res.send(html);
};

export const getCyclesTotalController: handler = async (req, res) => {
  req.purpose = "Get Cycles Total";
  const user = ensureUser(req.user);
  const result = await getCyclesTotal(req.qFilter, req.qOptions, user);

  const resp = new HttpSuccess({ data: result }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
