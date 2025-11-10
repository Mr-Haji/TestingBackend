import { handler } from "@defs/request";
import { ensureUser } from "@config/utils/misc";

import { getInvoices } from "../services/getInvoices";
import HttpSuccess from "@linked/http/HttpSuccess";

export const getInvoicesController: handler = async (req, res) => {
  req.purpose = "Get Cycles";
  const user = ensureUser(req.user);
  const invoices = await getInvoices(req.qFilter, req.qOptions, user);

  const resp = new HttpSuccess({ data: invoices }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
