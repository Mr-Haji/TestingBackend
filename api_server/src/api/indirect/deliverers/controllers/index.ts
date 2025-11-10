import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { getDeliverers, getDeliverersTotalCycles } from "../services/getDeliverers";

export const getDeliverersController: handler = async (req, res) => {
  req.purpose = "Get Deliverers";
  const user = ensureUser(req.user);
  const deliverers = await getDeliverers(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: deliverers }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getDeliverersTotalCyclesController: handler = async (req, res) => {
  req.purpose = "Get Deliverers Total Cycles";
  const user = ensureUser(req.user);
  const totalCount = await getDeliverersTotalCycles(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: totalCount }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getDelivererController: handler = async (req, res) => {
  req.purpose = "Get Deliverer";
  const user = ensureUser(req.user);
  const deliverers = await getDeliverers({ ...req.qFilter, _id: req.params.id }, { ...req.qOptions, limit: 1 }, user);
  const resp = new HttpSuccess({ data: deliverers[0] }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
