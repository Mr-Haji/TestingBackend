import { handler } from "@defs/request";
import HttpSuccess from "@linked/http/HttpSuccess";
import ClientError from "@config/linked/errors/ClientError";
import { getSystemBalance } from "../services/getSystemBalance";

export const getSystemBalanceController: handler = async (req, res) => {
  req.purpose = "Get System Balance";
  const medium = req.query.medium as "cash" | "bank";

  if (!["cash", "bank"].includes(medium)) {
    throw new ClientError("medium must be cash or bank", "moyen doit être cash ou bank");
  }

  const balance = await getSystemBalance(medium);

  const resp = new HttpSuccess({ data: balance }, req.purpose);

  return res.status(200).json(resp.payload);
};
