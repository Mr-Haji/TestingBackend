import HttpSuccess from "@linked/http/HttpSuccess";
import { handler } from "@defs/request";
import { quickDeliver } from "../services/quickDeliver";
import { packChange } from "../services/packChange";
import { ensureSession, ensureUser } from "../../../../config/utils/misc";
import { bulkStartOrders } from "../services/bulkStartOrders";
import { checkNeedsPickup } from "../services/checkNeedsPickup";

export const quickDeliverController: handler = async (req, res) => {
  req.purpose = "Fulfill Order Asap";
  const id = req.params.id;
  const data = req.body;

  const order = await quickDeliver(id, data);

  const resp = new HttpSuccess({ data: order }, req.purpose);

  res.json(resp.payload);
};

export const packChangeController: handler = async (req, res) => {
  req.purpose = "Change Client Packs";

  const session = ensureSession(req.session);
  const data = req.body;

  const result = await packChange(data, session);

  await session.commitTransaction();
  session.endSession();

  const resp = new HttpSuccess({ data: result }, req.purpose);

  res.json(resp.payload);
};

export const bulkStartOrdersController: handler = async (req, res) => {
  req.purpose = "Bulk Start Orders";
  const user = ensureUser(req.user);

  const succeeded = await bulkStartOrders(user);

  const resp = new HttpSuccess({ data: succeeded }, req.purpose);

  res.json(resp.payload);
};

export const checkNeedsPickupController: handler = async (req, res) => {
  req.purpose = "Check if Pickup is needeed";
  const user = ensureUser(req.user);

  const needsPickup = await checkNeedsPickup(user);

  const resp = new HttpSuccess({ data: needsPickup }, req.purpose);

  res.json(resp.payload);
};
