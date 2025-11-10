import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { getCycles } from "../services/getCycles";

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
  const cycles = await getCycles({ _id: req.params.id, ...req.qFilter }, { ...req.qOptions, limit: 1 }, user);
  const cycle = cycles[0];

  const resp = new HttpSuccess({ data: cycle }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
