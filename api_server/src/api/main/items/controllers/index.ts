import HttpSuccess from "@linked/http/HttpSuccess";

import { handler } from "@defs/request";
import { getItems } from "../services/getItems";
import { addItems } from "../services/addItems";
import { delItem } from "../services/delItem";
import { ensureSession, ensureUser } from "@config/utils/misc";
import { editItem } from "../services/editItem";
import { getItemsCount } from "../services/getItemsCount";
import { getItemClientInfo } from "../utils";

export const getItemsController: handler = async (req, res) => {
  req.purpose = "Get Items";
  const user = ensureUser(req.user);
  const items = await getItems(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: items }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getItemController: handler = async (req, res) => {
  req.purpose = "Get Item";
  const user = ensureUser(req.user);
  const items = await getItems({ _id: req.params.id }, { ...req.qOptions, limit: 1, projection: {} }, user, true);
  const item = items[0];
  if (item && ["true", "1", "yes"].includes(req.query.populate_client + "")) {
    (item.client as any) = await getItemClientInfo(item.client._id, user.role);
  }
  const resp = new HttpSuccess({ data: item }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const addItemsController: handler = async (req, res) => {
  req.purpose = "Add Item";
  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);
  const items = await addItems(data, user, session);
  await session.commitTransaction();
  session.endSession();
  const resp = new HttpSuccess({ data: items }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const delItemController: handler = async (req, res) => {
  req.purpose = "Delete Item";
  const item = await delItem(req.params.id);
  const resp = new HttpSuccess({ data: item }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const editItemController: handler = async (req, res) => {
  req.purpose = "Edit Item";
  const id = req.params.id;
  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const item = await editItem(id, data, user, session);

  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: item }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const getItemsCountController: handler = async (req, res) => {
  req.purpose = "Get Items Count";

  const user = ensureUser(req.user);
  const filterOption = req.query.filter as string | undefined;
  const count = await getItemsCount(user, filterOption);

  const resp = new HttpSuccess({ data: count }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
