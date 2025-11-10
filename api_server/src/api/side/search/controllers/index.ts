import HttpSuccess from "@linked/http/HttpSuccess";
import { handler } from "@defs/request";
import { getResults } from "../services/getResults";

export const getResultsController: handler = async (req, res) => {
  req.purpose = "Get Search Results";

  const results = await getResults(req.query.s as string, req.query._collections as string);

  const resp = new HttpSuccess({ data: results }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
