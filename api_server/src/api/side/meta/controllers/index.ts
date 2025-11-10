import { handler } from "@defs/request";
import { ensureUser } from "@config/utils/misc";
import HttpSuccess from "@linked/http/HttpSuccess";
import { getStatusCounts } from "../services/getStatusCounts";
import { getDelivererCounts } from "../services/getDelivererCounts";
import { getWarehouseCounts } from "../services/getWarehouseCounts";
import { getThumbsCounts } from "../services/getThumbsCounts";
import { getRatingCounts } from "../services/getRatingCounts";
import { getSupportCategoryCounts } from "../services/getSupportCategoriesCount";

export const getStatusCountsController: handler = async (req, res) => {
  req.purpose = "Get Status Counts";
  const model = req.params.model;
  const user = ensureUser(req.user);

  const counts = await getStatusCounts(model, req.qFilter!, user);
  const resp = new HttpSuccess({ data: counts }, req.purpose);

  res.status(resp.status).json(resp.payload);
};

export const getDelivererCountsController: handler = async (req, res) => {
  req.purpose = "Get Deliverer Counts";
  const model = req.params.model;
  const user = ensureUser(req.user);

  const counts = await getDelivererCounts(model, req.qFilter!, user);
  const resp = new HttpSuccess({ data: counts }, req.purpose);

  res.status(resp.status).json(resp.payload);
};

export const getWarehouseCountsController: handler = async (req, res) => {
  req.purpose = "Get Warehouse Counts";
  const model = req.params.model;
  const user = ensureUser(req.user);

  const counts = await getWarehouseCounts(model, req.qFilter!, user);
  const resp = new HttpSuccess({ data: counts }, req.purpose);

  res.status(resp.status).json(resp.payload);
};

export const getThumbsController: handler = async (req, res) => {
  req.purpose = "Get Thumbs Counts";
  const model = req.params.model;
  const user = ensureUser(req.user);

  const counts = await getThumbsCounts(model, req.qFilter!, user);
  const resp = new HttpSuccess({ data: counts }, req.purpose);

  res.status(resp.status).json(resp.payload);
};


export const getRatingController: handler = async (req, res) => {
  req.purpose = "Get Rating Counts";
  const model = req.params.model;
  const ratingType = req.params.ratingType;
  const user = ensureUser(req.user);

  const counts = await getRatingCounts(model, ratingType, req.qFilter!, user);
  const resp = new HttpSuccess({ data: counts }, req.purpose);

  res.status(resp.status).json(resp.payload);
};

export const getSupportCategoryController: handler = async (req, res) => {
  req.purpose = "Get Support Category Counts";
  const user = ensureUser(req.user);
  const model = req.params.model;
  const counts = await getSupportCategoryCounts(model, req.qFilter!, user);
  const resp = new HttpSuccess({ data: counts }, req.purpose);

  res.status(resp.status).json(resp.payload);
};


