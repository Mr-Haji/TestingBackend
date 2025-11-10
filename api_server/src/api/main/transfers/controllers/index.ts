import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureSession, ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { addTransfer } from "../services/addTransfer";
import { delTransfer } from "../services/delTransfer";
import { editTransfer } from "../services/editTransfer";
import { getTransfers } from "../services/getTransfers";

export const getTransfersController: handler = async (req, res) => {
  req.purpose = "Get Transfers";
  const user = ensureUser(req.user);
  const transfers = await getTransfers(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: transfers }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getTransferController: handler = async (req, res) => {
  req.purpose = "Get Transfer";
  const user = ensureUser(req.user);
  const transfers = await getTransfers({ _id: req.params.id }, { ...req.qOptions, limit: 1 }, user, true);
  const transfer = transfers[0];
  const resp = new HttpSuccess({ data: transfer }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const addTransferController: handler = async (req, res) => {
  req.purpose = "Add Transfer";
  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const transfer = await addTransfer(data, user, session);
  const resp = new HttpSuccess({ data: transfer }, req.purpose, 201);

  await session.commitTransaction();
  session.endSession();

  res.status(resp.status).json(resp.payload);
};

export const editTransferController: handler = async (req, res) => {
  req.purpose = "Edit Transfer";
  const id = req.params.id;
  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const transfer = await editTransfer(id, data, user, session);

  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: transfer }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const delTransferController: handler = async (req, res) => {
  req.purpose = "Delete Transfer";
  const id = req.params.id;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const transfer = await delTransfer(id, user, session);
  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: transfer }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
