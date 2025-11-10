import HttpSuccess from "@linked/http/HttpSuccess";
import { handler } from "@defs/request";
import { getStickers } from "../services/getStickers";
import { getOrders } from "../services/getOrders";
import { ensureUser } from "../../../../config/utils/misc";

export const getStickersController: handler = async (req, res) => {
  req.purpose = "Get Sticker HTML";
  const html = await getStickers(req.body);

  const resp = new HttpSuccess({ data: html }, req.purpose);

  return res.status(200).json(resp.payload);
};

export const getOrdersController: handler = async (req, res) => {
  req.purpose = "Get Orders Stickers";

  const user = ensureUser(req.user);
  const data = await getOrders(req.body, user);

  const resp = new HttpSuccess({ data }, req.purpose);

  return res.status(200).json(resp.payload);
};

// export const getStatusCountsController : handler = async (req, res) => {
//     req.purpose = "Get Status Counts";
//     const model = req.params.model;
//     const user = ensureUser(req.user);

//     const counts = await getStatusCounts(model, user);
//     const resp = new HttpSuccess({ data: counts }, req.purpose);

//     res.status(resp.status).json(resp.payload);
//   };
