import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureSession, ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { addContainer } from "../services/addContainer";
import { editContainer } from "../services/editContainer";
import { getContainers } from "../services/getContainers";
import { getItemData } from "../services/getItemData";
import { getOrderData } from "../services/getOrderData";

export const getContainersController: handler = async (req, res) => {
  req.purpose = "Get Containers";
  const user = ensureUser(req.user);
  const containers = await getContainers(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: containers }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getContainerController: handler = async (req, res) => {
  req.purpose = "Get Container";
  const user = ensureUser(req.user);
  const containers = await getContainers({ _id: req.params.id }, { ...req.qOptions, limit: 1 }, user);
  const container = containers[0];
  const resp = new HttpSuccess({ data: container }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const addContainerController: handler = async (req, res) => {
  req.purpose = "Add Container";
  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const container = await addContainer(data, user, session);
  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: container }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const editContainerController: handler = async (req, res) => {
  req.purpose = "Edit Container";
  const id = req.params.id;
  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const container = await editContainer(id, data, user, session);
  const resp = new HttpSuccess({ data: container }, req.purpose, 202);

  await session.commitTransaction();
  session.endSession();

  res.status(resp.status).json(resp.payload);
};

export const getContainerItemDataController: handler = async (req, res) => {
  req.purpose = "Get Container Item Metadata";
  const id = req.params.id;
  const metadata = await getItemData(id);
  const resp = new HttpSuccess({ data: metadata }, req.purpose);
  res.json(resp.payload);
};

export const getContainerOrderDataController: handler = async (req, res) => {
  req.purpose = "Get Container Order Metadata";
  const id = req.params.id;
  const user = ensureUser(req.user);
  const options = {
    noLockedClients: Boolean(req.query["noLockedClients"]),
    noPrintedOrders: Boolean(req.query["noPrintedOrders"]),
  };
  const data = await getOrderData(id, user, options);
  const resp = new HttpSuccess({ data: data }, req.purpose);
  res.json(resp.payload);
};
