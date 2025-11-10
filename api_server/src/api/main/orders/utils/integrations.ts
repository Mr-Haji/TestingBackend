import ClientError from "@config/linked/errors/ClientError";
import { IWarehouse } from "@defs/warehouse";
import assert from "assert";
import fetch from "isomorphic-fetch";
import { editOrder } from "../services/editOrder";
import { getReqUser } from "@modulesB/auth/utils/misc";
import { ClientSession, startSession } from "mongoose";
import Order from "@models/Order";
import { IOrder } from "@defs/order";
import { reqUser } from "@defs/request";
import {
  cancelTransfers,
  clearOrderDeliverer,
  getAutoDeliverer,
  unlockOrderItems,
  unreserveOrderItems,
  validateFulfilledOrderItemsUpdated,
} from ".";
import { chargeRefusalOrder, createOrderPayments } from "./payment";
import { createEvent } from "@config/utils/misc";

const integrations = {
  elog: { url: "https://livreur-api.elog.ma/fetch-status" },
};

type elogResponse =
  | {
      status: "error";
      code: number;
      message: string;
      data: null;
      errors: null;
    }
  | {
      status: "success";
      code: 200;
      message: string;
      data: {
        status: {
          statut_code: "DELIVERED" | "POSTPONED" | "NOANSWER" | "UNREACHABLE" | "OUT_OF_AREA" | "CANCELED" | "REFUSED" | "ERR";
          statut_name: string;
        }[];
      };
    };

export async function initIntegrationSync(warehouse_id: string, integration: IWarehouse["integration"]) {
  assert(integration, "Integration not found");

  const orders = await getRelevantOrders(warehouse_id);

  if (integration.system === "elog") await handleElogIntegration(orders, warehouse_id, integration.apiKey);
}

export function validateSyncAttempt(lastSyncDate?: Date) {
  if (!lastSyncDate) return;
  const lastSync = new Date(lastSyncDate).getTime();
  const now = Date.now();
  const diff = now - lastSync;
  const hours = diff / 1000 / 60 / 60;
  if (hours < 1) throw new ClientError("Sync attempt too soon");
}

async function getElogOrderStatus(parcel_code: string, integration: { apiKey: string; url: string }) {
  const response = await fetch(integrations.elog.url, {
    method: "POST",
    headers: { "content-type": "application/json", Authorization: `Bearer ${integration.apiKey}` },
    body: JSON.stringify({}),
  });

  if (!response.ok) {
    console.log(`api integration elog error: ${response.statusText}`);
    return;
  }
  const data: elogResponse = await response.json();
  if (data.status !== "success") {
    console.log(`elog api sync didn't succeed: `, data, `failed integration sync`);
    return;
  }

  return data.data.status[0].statut_code;
}

async function handleElogIntegration(orders: IOrder[], warehouse_id: string, apiKey: string) {
  const user = await getReqUser({ role: "warehouse", "warehouse._id": warehouse_id });
  assert(user, "User not found");
  for (const order of orders) {
    const session = await startSession();
    try {
      const elogStatus = await getElogOrderStatus(order._id, { apiKey: apiKey, url: integrations.elog.url });
      if (elogStatus === "DELIVERED") {
        await hackEditOrder(order, "fulfilled", user, session);
      }
      if (elogStatus === "CANCELED") {
        await hackEditOrder(order, "cancelled", user, session);
      }
      if (elogStatus === "REFUSED") {
        await hackEditOrder(order, "refused", user, session);
      }
    } catch (err) {
      console.log(`error syncing elog order: ${order._id}`, err, `failed integration sync`);
      await session.abortTransaction();
    } finally {
      session.endSession();
    }
  }
}

function getRelevantOrders(warehouse_id: string) {
  // @ts-ignore
  return Order.find({
    // @ts-ignore
    "warehouse._id": warehouse_id,
    locked_items: true,
    status: { $nin: ["fulfilled", "cancelled"] },
    "timestamps.created": { $gte: Date.now() - 1000 * 60 * 60 * 24 * 7 /* a week ago */ },
  }).lean() as unknown as Promise<IOrder[]>;
}

async function hackEditOrder(order: IOrder, status: string, user: reqUser, session: ClientSession) {
  if (status === "fulfilled" && order.status !== "fulfilled") {
    // @ts-ignore
    order.status = "fulfilled";
    order.deliverer ||= await getAutoDeliverer(order.warehouse!._id, order.target.city);
    const { items, products } = await validateFulfilledOrderItemsUpdated(order, [], user, session);
    order.items = items;
    order.products = products;
    order.reserved = false;
    order.variableProducts = false;
    await createOrderPayments(order, session);
    order.events!.push(createEvent(user, "Order Fulfilled via api integration", "Commande livrée via l'intégration api"));
  }

  if (status === "cancelled" && order.status !== "cancelled") {
    if (order.reserved) await unreserveOrderItems(order._id, session);
    if (order.status === "in progress") {
      await clearOrderDeliverer(order._id, order.deliverer!._id, session);
    }
    if (order.locked_items) await unlockOrderItems(order._id, user, session);
    // @ts-ignore
    order.status = "cancelled";
    order.reserved = false;
    // don't remove deliverer if hes the one that cancelled it.
    if (user.role !== "deliverer") order.deliverer = undefined;
    await cancelTransfers(order._id, user, session);
    order.events!.push(createEvent(user, "Order Cancelled", "Commande annulée"));
  }

  if (status === "refused" && !order.refused) {
    if (order.reserved) await unreserveOrderItems(order._id, session);
    if (order.status === "in progress") {
      // only time it can be refused right?
      await chargeRefusalOrder(order, session);
      await clearOrderDeliverer(order._id, order.deliverer!._id, session);
    }

    if (order.locked_items) await unlockOrderItems(order._id, user, session);

    order.status = "cancelled";
    order.reserved = false;
    // order.deliverer = undefined;
    order.refused = true;
    await cancelTransfers(order._id, user, session);
    order.events!.push(createEvent(user, "Order Refused", "Commande refusée"));
  }
}
