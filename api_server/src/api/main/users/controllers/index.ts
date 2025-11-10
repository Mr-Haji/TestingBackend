import HttpSuccess from "@linked/http/HttpSuccess";

import { handler } from "@defs/request";
import { getUsers } from "../services/getUsers";
import { addUser } from "../services/addUser";
import { editUser } from "../services/editUser";
import { ensureUser, ensureSession } from "@config/utils/misc";

export const getUsersController: handler = async (req, res) => {
  req.purpose = "Get Users";
  const user = ensureUser(req.user);
  const users = await getUsers(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: users }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getUserController: handler = async (req, res) => {
  req.purpose = "Get User";
  const user = ensureUser(req.user);
  const users = await getUsers({ _id: req.params.id }, { ...req.qOptions, limit: 1 }, user);
  const resp = new HttpSuccess({ data: users[0] }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const editUserController: handler = async (req, res) => {
  req.purpose = "Edit User";
  const id = req.params.id;
  const data = req.body;
  const session = ensureSession(req.session);
  const reqUser = ensureUser(req.user);

  const [user, callback] = await editUser(id, data, reqUser, session);

  await session.commitTransaction();
  session.endSession();
  const resp = new HttpSuccess({ data: user }, req.purpose);
  res.status(resp.status).json(resp.payload);
  callback?.();
};

export const addUserController: handler = async (req, res) => {
  req.purpose = "Add User";
  const data = req.body;
  const reqUser = ensureUser(req.user);

  const user = await addUser(data, reqUser);
  const resp = new HttpSuccess({ data: user }, req.purpose, 201);

  res.status(resp.status).json(resp.payload);
};
