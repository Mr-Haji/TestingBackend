import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { addIncident } from "../services/addIncident";
import { getIncidents } from "../services/getIncidents";

export const getIncidentsController: handler = async (req, res) => {
  req.purpose = "Get Incidents";
  const incidents = await getIncidents();

  const resp = new HttpSuccess({ data: incidents }, req.purpose);

  return res.json(resp.payload);
};

export const addIncidentController: handler = async (req, res) => {
  req.purpose = "Add Incident";
  const data = req.body;
  const user_agent = req.headers["user-agent"] as string | undefined;
  const user = ensureUser(req.user);

  const incident = await addIncident(data, user, user_agent);

  const resp = new HttpSuccess({ data: incident }, req.purpose);

  return res.json(resp.payload);
};
