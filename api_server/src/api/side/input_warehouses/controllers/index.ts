import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { getWarehouses } from "../services/getWarehouses";
import { getWarehouseOptions } from "../services/getWarehouseOptions";

export const getWarehousesController: handler = async (req, res) => {
  req.purpose = "Get Warehouses";
  const user = ensureUser(req.user);
  const warehouses = await getWarehouses(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: warehouses }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getWarehouseOptionsController: handler = async (req, res) => {
  req.purpose = "Get Warehouse Options";
  const user = ensureUser(req.user);
  const options = await getWarehouseOptions(user);
  const resp = new HttpSuccess({ data: options }, req.purpose);
  res.json(resp.payload);
};
