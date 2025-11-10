import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { getAsDeliverer } from "../services/getAsDeliverer";

export const getAsDelivererController: handler = async (req, res) => {
  req.purpose = "Get Deliverer Options";
  const user = ensureUser(req.user);
  const warehouseId = req.query.warehouse_id as string;

  const options = await getAsDeliverer(user, warehouseId);
  const resp = new HttpSuccess({ data: options }, req.purpose);
  res.json(resp.payload);
};
