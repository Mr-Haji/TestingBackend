import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { getClients } from "../services/getClients";

export const getClientsController: handler = async (req, res) => {
  req.purpose = "Get Clients";
  const user = ensureUser(req.user);
  const clients = await getClients(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: clients }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
