import ClientError from "@config/linked/errors/ClientError";
import { reqUser } from "@defs/request";
import Purge from "@models/Purge";
import Order from "@models/Order";
import { ClientSession } from "mongoose";
import { validateEditPurge } from "../validation/edit";
import { computeProducts, createEvent } from "@config/utils/misc";
import { finalizePurgeItems, validatePurgeDeliverer } from "../utils";
import { createPurgePayments } from "../utils/payment";
import { ensureCityExists } from "@modulesB/cities/utils";

export const editPurge = async (id: string, data: any, user: reqUser, session: ClientSession): Promise<any> => {
  const purge = await Purge.findOne({ _id: id });

  if (!purge) {
    throw new ClientError("Purge does not exist", "Retour introuvable");
  }

  purge.status ||= "fulfilled";
  purge.kind ||= "onsite";
  purge.created_by ||= "client";

  const fields = await validateEditPurge(data, purge.status, purge.kind, user.role);

  purge.events ??= [];

  if (typeof fields.desired_date !== "undefined") {
    if (!fields.desired_date) {
      purge.desired_date = undefined;
    } else {
      purge.desired_date = fields.desired_date;
    }
  }

  if (typeof fields.deliverer_id === "string") {
    if (fields.deliverer_id === "" && purge.deliverer) {
      purge.deliverer = undefined;
    }
    if (fields.deliverer_id !== "") {
      if (purge.deliverer?._id !== fields.deliverer_id) {
        purge.deliverer = await validatePurgeDeliverer(fields.deliverer_id, purge.warehouse._id);
      }
    }
  }

  if (fields.target?.city) {
    await ensureCityExists(fields.target.city);
    purge.target!.city = fields.target.city;
  }

  if (fields.target?.name) {
    purge.target!.name = fields.target.name;
  }

  if (fields.target?.phone) {
    purge.target!.phone = fields.target.phone;
  }

  if (fields.status === "pending") {
    purge.status = "pending";
    purge.events!.push(createEvent(user, "Purge pending", "Retour en attente"));
  }

  if (fields.status === "in progress") {
    if (purge.deliverer?._id !== user._id) {
      throw new ClientError(`${user.role} cannot initiate purge`, `${user.role} ne peut pas lancer le retours`);
    }
    purge.status = "in progress";
    purge.events!.push(createEvent(user, "Purge in progress", "Retour en route"));
  }

  if (fields.status === "fulfilled") {
    if (purge.kind === "onsite" && user.role !== "warehouse") {
      throw new ClientError(
        `${user.role} cannot fulfill ${purge.kind} purge`,
        `${user.role} ne peut pas terminer le retour de type ${purge.kind}`
      );
    }

    if (purge.kind === "delivered" && user.role !== "deliverer") {
      throw new ClientError(
        `${user.role} cannot fulfill ${purge.kind} purge`,
        `${user.role} ne peut pas terminer le retour de type ${purge.kind}`
      );
    }

    const items = await finalizePurgeItems(purge._id, fields.items!, purge.client._id, user, session);
    purge.items = items.map(it => ({
      _id: it._id,
      product: { _id: it.product._id },
    }));
    purge.products = computeProducts(items);
    await createPurgePayments(purge, session); // kind === "delivered"?
    purge.status = "fulfilled";
    purge.events!.push(createEvent(user, "Purge fulfilled", "Retour terminé"));
  }

  if (fields.status === "cancelled") {
    purge.deliverer = undefined;
    purge.status = "cancelled";
    purge.events!.push(createEvent(user, "Purge cancelled", "Retour annulé"));
  }


  if (typeof fields.show_client === "boolean") {
    const orders = await Order.find({ "items._id": { $in: data.items } });

    for (const order of orders) {
      order.show_client = fields.show_client;
      await order.save({ session });
    }

  }

  if (typeof fields.show_client === "boolean") {
    purge.show_client = fields.show_client;
  }

  if (fields.support_request) {
    const created_by = { _id: user._id, role: user.role, name: user.name };
    purge.support_requests = purge.support_requests || [];
    purge.support_requests.push({ created_by, ...fields.support_request });
  }

  await purge.save({ session });

  return purge;
};
