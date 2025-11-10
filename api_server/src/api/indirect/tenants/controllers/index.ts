import HttpSuccess from "@config/linked/http/HttpSuccess";
import assert from "assert";
import { handler } from "@defs/request";
import { ensureUser } from "@config/utils/misc";
import { getTenantData } from "../services/getTenantData";
import { getAgents } from "../services/getAgents";
import { addAgent } from "../services/addAgent";
import { editAgent } from "../services/editAgent";

export const getTenantDataController: handler = async (req, res) => {
  req.purpose = "Get Tenant Data";
  const id = req.params.id as string;
  const tenant = await getTenantData(id);
  const resp = new HttpSuccess({ data: tenant }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getAgentsController: handler = async (req, res) => {
  req.purpose = "Get Tenant Agents";
  const user = ensureUser(req.user);

  assert(user.role === "tenant");

  const agents = await getAgents(user.tenant._id);
  const resp = new HttpSuccess({ data: agents }, req.purpose);

  res.status(resp.status).json(resp.payload);
};

export const addAgentController: handler = async (req, res) => {
  req.purpose = "Add Team Agent";
  const user = ensureUser(req.user);
  const data = req.body;

  assert(user.role === "tenant");

  const agent = await addAgent(user, data);

  const resp = new HttpSuccess({ data: agent }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const editAgentController: handler = async (req, res) => {
  req.purpose = "Edit Team Agent";
  const id = req.params.id;
  const user = ensureUser(req.user);
  const data = req.body;

  assert(user.role === "tenant");

  const agent = await editAgent(id, data, user);

  const resp = new HttpSuccess({ data: agent }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
