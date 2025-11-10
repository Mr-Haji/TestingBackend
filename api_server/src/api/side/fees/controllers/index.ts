import { handler } from "@defs/request";
import HttpSuccess from "@linked/http/HttpSuccess";
import { getFees } from "../services/getFees";
import { ensureSession, ensureUser } from "@config/utils/misc";
import { addFees } from "../services/addFees";
import { editFee } from "../services/editFee";
import { delFee } from "../services/delFee";
import { getPublicFees } from "../services/getPublicFees";
import { getExcelPublicFees } from "../services/getExcelPublicFees";
import { getExcelFees } from "../services/getExcelFees";
import { getJsonSheet } from "../services/getJsonSheet";
import { getActivePacks } from "../services/getActivePacks";

export const getFeesController: handler = async (req, res) => {
  req.purpose = "Get Fees";
  const fees = await getFees(req.qFilter, req.qOptions);
  const resp = new HttpSuccess({ data: fees }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getPublicFeesController: handler = async (req, res) => {
  req.purpose = "Get Public Fees";
  const fees = await getPublicFees();
  const resp = new HttpSuccess({ data: fees }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getExcelPublicFeesController: handler = async (req, res) => {
  req.purpose = "Get Excel Public Fees";
  const buffer = await getExcelPublicFees();
  res.set("Content-Type", "application/vnd.ms-excel");
  res.send(buffer);
};

export const getExcelFeesController: handler = async (req, res) => {
  req.purpose = "Get Excel Fees";
  const fees_id = req.params.id;
  const buffer = await getExcelFees(fees_id);
  res.set("Content-Type", "application/vnd.ms-excel");
  res.send(buffer);
};

export const getJsonSheetController: handler = async (req, res) => {
  req.purpose = "Get Sheet JSON";
  const sheet_id = req.query["sheet_id"] as string;
  const json = await getJsonSheet(sheet_id);
  const resp = new HttpSuccess({ data: json }, req.purpose);
  return res.json(resp.payload);
};

export const getFeeController: handler = async (req, res) => {
  req.purpose = "Get Fee";
  const fees = await getFees({ _id: req.params.id }, { ...req.qOptions, limit: 1 });
  const resp = new HttpSuccess({ data: fees[0] }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const addFeesController: handler = async (req, res) => {
  req.purpose = "Add Fees";
  const user = ensureUser(req.user);
  const data = req.body;

  const fees = await addFees(data, user);

  const resp = new HttpSuccess({ data: fees }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const editFeesController: handler = async (req, res) => {
  req.purpose = "Edit Fees";
  const id = req.params.id;
  const data = req.body;
  const session = ensureSession(req.session);

  const fees = await editFee(id, data, session);

  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: fees }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const delFeesController: handler = async (req, res) => {
  req.purpose = "Delete Fees";
  const id = req.params.id;

  const fees = await delFee(id);

  const resp = new HttpSuccess({ data: fees }, req.purpose);

  return res.status(200).json(resp.payload);
};

export const getActivePacksController: handler = async (req, res) => {
  req.purpose = "Get Active Packs";
  const packs = await getActivePacks();
  const resp = new HttpSuccess({ data: packs }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
