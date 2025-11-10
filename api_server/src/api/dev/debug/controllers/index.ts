import HttpSuccess from "../../../../config/linked/http/HttpSuccess";
import { handler } from "../../../../config/linked/types/request";
import { getDoubleTransfers } from "../services/getDoubleTransfers";
import { getStuckPayments2 } from "../services/getStuckPayments";

export const getStuckPaymentsController: handler = async (req, res) => {
  req.purpose = "Get Stuck Payments";
  const data = await getStuckPayments2();
  const resp = new HttpSuccess({ data }, req.purpose);
  return res.json(resp.payload);
};

export const getDoubleTransfersController: handler = async (req, res) => {
  req.purpose = "Get Double Transfers";
  const data = await getDoubleTransfers();
  const resp = new HttpSuccess({ data }, req.purpose);
  return res.json(resp.payload);
};
