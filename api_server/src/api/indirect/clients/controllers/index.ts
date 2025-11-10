import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";
import { handler } from "@defs/request";
import { getClients } from "../services/getClients";
import { getMembers } from "../services/getMembers";
import { addMember } from "../services/addMember";
import { editMember } from "../services/editMember";

export const getClientsController: handler = async (req, res) => {
  req.purpose = "Get Clients";
  const user = ensureUser(req.user);
  const client = await getClients(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: client }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getClientController: handler = async (req, res) => {
  req.purpose = "Get Client";
  const user = ensureUser(req.user);
  const client = await getClients({ ...req.qFilter, _id: req.params.id }, { ...req.qOptions, limit: 1 }, user);
  const resp = new HttpSuccess({ data: client[0] }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getClientsMainUserController: handler = async (req, res) => {
  req.purpose = "Get Client";
  const user = ensureUser(req.user);
  const client = await getClients({ ...req.qFilter, "client._id": req.params.id }, { ...req.qOptions, limit: 1 }, user);
  const resp = new HttpSuccess({ data: client[0] }, req.purpose);
  res.status(resp.status).json(resp.payload);
};


export const getMembersController: handler = async (req, res) => {
  req.purpose = "Get Client Members";
  const user = ensureUser(req.user);

  if (user.role !== "client") throw new Error("no access");

  const members = await getMembers(user.client._id, user._id);
  const resp = new HttpSuccess({ data: members }, req.purpose);

  res.status(resp.status).json(resp.payload);
};

export const addMemberController: handler = async (req, res) => {
  req.purpose = "Add Team Member";
  const user = ensureUser(req.user);
  const data = req.body;

  if (user.role !== "client" || !user.isMainUser) throw new Error("no access");

  const member = await addMember(user, data);

  const resp = new HttpSuccess({ data: member }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const editMemberController: handler = async (req, res) => {
  req.purpose = "Edit Team Member";
  const id = req.params.id;
  const user = ensureUser(req.user);
  const data = req.body;

  if (user.role !== "client" || !user.isMainUser) throw new Error("no access");

  const member = await editMember(id, data, user);

  const resp = new HttpSuccess({ data: member }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
