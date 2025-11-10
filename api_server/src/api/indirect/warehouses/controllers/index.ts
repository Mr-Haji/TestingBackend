import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { getWarehouses } from "../services/getWarehouses";

export const getWarehousesController: handler = async (req, res) => {
  req.purpose = "Get Warehouses";
  const user = ensureUser(req.user);
  const warehouses = await getWarehouses(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: warehouses }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getWarehouseController: handler = async (req, res) => {
  req.purpose = "Get Warehouse";
  const user = ensureUser(req.user);
  const warehouses = await getWarehouses({ ...req.qFilter, _id: req.params.id }, { ...req.qOptions, limit: 1 }, user);
  const resp = new HttpSuccess({ data: warehouses[0] }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getWarehouseByCityController: handler = async (req, res) => {
  req.purpose = "Get Warehouse By City";
  const user = ensureUser(req.user);
  const warehouses = await getWarehouses({  "warehouse.city": req.params.city }, {  limit: 1 }, user);
  const resp = new HttpSuccess({ data: warehouses[0] }, req.purpose);
  res.status(resp.status).json(resp.payload);
};