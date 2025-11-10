import { handler } from "@defs/request";

import { getEvents } from "../services/getEvents";
import HttpSuccess from "@linked/http/HttpSuccess";

export const getEventsController: handler = async (req, res) => {
  req.purpose = "Get Events";
  const id = req.params.id;
  const events = await getEvents(id, req.qOptions);

  const resp = new HttpSuccess({ data: events }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
