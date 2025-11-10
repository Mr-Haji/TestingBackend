import HttpSuccess from "@linked/http/HttpSuccess";
import { handler } from "@defs/request";
import { addVisit } from "../services/addVisit";

export const addVisitController: handler = async (req, res) => {
  req.purpose = "Increment client _id visit";
  const client_id = req.params.client_id;
  const ip = req.ip;
  const headers = req.headers;

  await addVisit(client_id, ip, headers);

  const resp = new HttpSuccess({ ok: true }, req.purpose);

  res.json(resp.payload);
};
