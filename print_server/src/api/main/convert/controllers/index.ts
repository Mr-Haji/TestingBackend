import HttpSuccess from "@linked/http/HttpSuccess";
import { handler } from "@defs/request";
import { getPdf } from "../services/getPdf";

export const getPdfController: handler = async (req, res) => {
  req.purpose = "Get base64 PDF ";
  const data = await getPdf(req.body);
  const resp = new HttpSuccess({ data: data }, req.purpose);
  return res.json(resp.payload);
};
