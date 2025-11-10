import HttpSuccess from "../../../../../config/linked/http/HttpSuccess";
import { handler } from "../../../../../config/linked/types/request";
import { delFetus } from "../services/delFetus";
import { getFetuses } from "../services/getFetuses";
import { verifyFetus } from "../services/verifyFetus";

export const getFetusesController: handler = async (req, res) => {
  req.purpose = "Get Fetuses";
  const fetuses = await getFetuses();
  const resp = new HttpSuccess({ data: fetuses }, req.purpose);
  return res.json(resp.payload);
};

export const verifyFetusController: handler = async (req, res) => {
  req.purpose = "Verify Fetus";
  const phone = req.params.phone;
  const user = await verifyFetus(phone);
  const resp = new HttpSuccess({ data: user }, req.purpose, 201);
  return res.status(resp.status).json(resp.payload);
};

export const delFetusController: handler = async (req, res) => {
  req.purpose = "Delete Fetus";
  const phone = req.params.phone;
  await delFetus(phone);
  const resp = new HttpSuccess({ data: { ok: true } }, req.purpose, 200);
  return res.status(resp.status).json(resp.payload);
};
