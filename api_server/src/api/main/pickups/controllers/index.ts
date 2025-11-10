import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureSession, ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { addPickup } from "../services/addPickup";
import { delPickup } from "../services/delPickup";
import { editPickup } from "../services/editPickup";
import { getPickups } from "../services/getPickups";

export const getPickupsController: handler = async (req, res) => {
  req.purpose = "Get Pickups";

  const user = ensureUser(req.user);

  const pickups = await getPickups(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: pickups }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getPickupController: handler = async (req, res) => {
  req.purpose = "Get Pickup";

  const user = ensureUser(req.user);

  const pickups = await getPickups({ _id: req.params.id }, { ...req.qOptions, limit: 1 }, user, true);
  const pickup = pickups[0] || null;
  const resp = new HttpSuccess({ data: pickup }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const addPickupController: handler = async (req, res) => {
  req.purpose = "Add Pickup";
  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const pickup = await addPickup(data, user, session);

  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: pickup }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const editPickupController: handler = async (req, res) => {
  req.purpose = "Edit Pickup";
  const id = req.params.id;
  const data = req.body;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const pickup = await editPickup(id, data, user, session);

  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: pickup }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const delPickupController: handler = async (req, res) => {
  req.purpose = "Delete Pickup";
  const id = req.params.id;
  const user = ensureUser(req.user);
  const session = ensureSession(req.session);

  const pickup = await delPickup(id, user, session);
  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: pickup }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
