import { computeProducts, createEvent, getDocumentClient, getListWarehouse } from "@config/utils/misc";
import { reqUser } from "@defs/request";
import Purge from "@models/Purge";
import Order from "@models/Order";
import { ClientSession } from "mongoose";
import { PURGE_API_VERSION } from "../../../../config/linked/types/purge";
import { finalizePurgeItems } from "../utils";
import { createPurgePayments } from "../utils/payment";
import { validateAddPurge } from "../validation/create";
import { getMainWarehouse } from "@modulesA/orders/utils";
import assert from "assert";
import { MinimalWarehouse } from "@defs/utils";

export const addPurge = async (data: any, user: reqUser, session: ClientSession) => {
  const fields = await validateAddPurge(data, user.role);

  assert(user.role === "client" || user.role === "warehouse");

  let warehouse: MinimalWarehouse;
  if (user.role === "warehouse") {
    warehouse = { _id: user.warehouse._id, city: user.warehouse.city, name: user.warehouse.name };
  } else {
    const mainWh = await getMainWarehouse();
    warehouse = { _id: mainWh._id, city: mainWh.city, name: mainWh.name };
  }

  const purge = new Purge({
    description: fields.description,
    client: await getDocumentClient(user.role === "client" ? user : fields.client_id!),
    warehouse: warehouse,
    api_version: PURGE_API_VERSION,
    events: [createEvent(user, `Purge created`, `Retours cree`)],
    created_by: user.role,
    kind: user.role === "warehouse" ? "onsite" : fields.kind,
    status: user.role === "warehouse" ? "fulfilled" : "pending",
    target: user.role === "warehouse" ? undefined : fields.target,
    desired_date: user.role === "warehouse" ? undefined : fields.desired_date,
    show_client: user.role === "client" ? true : fields.show_client,
  });

  if (purge.status === "fulfilled") {
    const items = await finalizePurgeItems(purge._id, fields.items!, fields.client_id!, user, session);
    purge.items = items.map(it => ({
      _id: it._id,
      product: { _id: it.product._id },
    }));
    purge.products = computeProducts(items);
    await createPurgePayments(purge, session); // charging for both onsite and offsite?
  }

  if (typeof fields.show_client === "boolean") {
    const orders = await Order.find({ "items._id": { $in: data.items } });

    for (const order of orders) {
      order.show_client = fields.show_client;
      await order.save({ session });
    }

  }

  await purge.save({ session });
};
