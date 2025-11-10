import { ICycle } from "@defs/cycle";
import { IPayment } from "@defs/payment";
import { IOrder } from "@defs/order";
import Payment from "@models/Payment";
import User from "@models/User";
import { getCurrentCycle } from "@modulesA/cycles/utils";
import {
  getClientOrderFee,
  getClientRefusalFee,
  getClientWarehousingFee,
  getWarehouseOrderFee,
  getWarehouseRefusalFee,
} from "@modulesB/fees/utils";
import { ClientSession } from "mongoose";
import { Document } from "mongoose";
import ClientError from "@linked/errors/ClientError";
import { getDaysSince } from "@config/utils/misc";
import Item from "@models/Item";
import { getClient, getClientPack } from "../../../../config/linked/utils";
import { rewardReferrer } from "../../../side/referrals/utils";
import { rewardTenant } from "@modulesC/tenants/utils";
import { getWarehouseData } from "../../../../config/cache/warehouse";
import assert from "assert";

export const createOrderPayments = async (order: IOrder, session: ClientSession) => {
  const cost = order.cost;
  const target_city = order.target.city;

  const order_client = await getClient(order.client._id);
  const client_pack = order_client.pack;

  assert(order.warehouse, `order ${order._id} warehouse not found`);
  const warehouse = await getWarehouseData(order.warehouse!._id);
  if (!warehouse) throw new Error(`warehouse ${order.warehouse!._id} not found for order ${order._id}`);

  const clientFee = await getClientOrderFee(warehouse.city, target_city, client_pack);
  const clientFinalWarehousingFee = await getFinalWarehousingFee(
    client_pack,
    order.items!.map(it => it._id)
  );
  const wareFee = await getWarehouseOrderFee(warehouse.fees.warehouse.order, target_city);
  const delFee = await getWarehouseOrderFee(warehouse.fees.deliverer.order, target_city);

  const clientCycle = await getCurrentCycle("admin-to-client", [order.client._id]);
  const adminCycle = await getCurrentCycle("warehouse-to-admin", [warehouse._id]);
  const warehouseCycle = await getCurrentCycle("deliverer-to-warehouse", [order.deliverer!._id, warehouse._id]);

  const paymentToClient1 = new Payment({
    type: "order",
    amount: cost,
    status: "pending",
    description: "Order Completed",
    order: { _id: order._id, client: { _id: order.client._id } },
    details: {
      cost: cost,
      city: target_city,
      condition: clientFee._id,
    },
  });

  const paymentToClient2 = new Payment({
    type: "order",
    amount: 0 - clientFee.fee,
    status: "pending",
    description: "Order Fee",
    order: { _id: order._id, client: { _id: order.client._id } },
    details: {
      city: target_city,
      condition: clientFee._id,
    },
    bonusable: true,
  });

  const paymentToClient3 = new Payment({
    type: "order",
    amount: 0 - clientFinalWarehousingFee.fee,
    status: "pending",
    description: "Items Delivery Warehousing Fee",
    order: { _id: order._id, client: { _id: order.client._id } },
    details: clientFinalWarehousingFee.details,
    bonusable: true,
  });

  const paymentToAdmin1 = new Payment({
    type: "order",
    amount: cost,
    status: "fulfilled",
    description: "Order Completed",
    order: { _id: order._id, client: { _id: order.client._id } },
    details: {
      cost: cost,
    },
  });

  const paymentToAdmin2 = new Payment({
    type: "order",
    amount: 0 - wareFee.fee,
    status: "fulfilled",
    description: "Order Fee",
    order: { _id: order._id, client: { _id: order.client._id } },
    details: {
      city: target_city,
      fee: wareFee.fee,
    },
  });

  const paymentToWarehouse1 = new Payment({
    type: "order",
    amount: cost,
    status: "fulfilled",
    description: "Order Completed",
    order: { _id: order._id, client: { _id: order.client._id } },
    details: {
      cost: cost,
    },
  });
  const paymentToWarehouse2 = new Payment({
    type: "order",
    amount: 0 - delFee.fee,
    status: "fulfilled",
    description: "Order Fee",
    order: { _id: order._id, client: { _id: order.client._id } },
    details: {
      city: target_city,
      fee: delFee.fee,
    },
  });

  // const extraPayments = await checkReferralPayments(order.client, session);
  // extraPayments?.forEach(payment => addPaymentToCycle(clientCycle, payment));

  addPaymentToCycle(clientCycle, paymentToClient1);
  addPaymentToCycle(clientCycle, paymentToClient2);
  addPaymentToCycle(clientCycle, paymentToClient3);
  //
  addPaymentToCycle(adminCycle, paymentToAdmin1);
  addPaymentToCycle(adminCycle, paymentToAdmin2);
  //
  addPaymentToCycle(warehouseCycle, paymentToWarehouse1);
  addPaymentToCycle(warehouseCycle, paymentToWarehouse2);

  await clientCycle.save({ session });
  await adminCycle.save({ session });
  await warehouseCycle.save({ session });
  if (order_client.tenant) {
    await rewardTenant(
      order_client.tenant._id,
      { _id: order_client._id, brand_name: order_client.brand.name },
      [order._id],
      session
    );
  }
  if (order_client.referrer_client) {
    await rewardReferrer(
      order_client.referrer_client._id,
      { _id: order_client._id, date_created: order_client.date_created },
      [order._id],
      session
    );
  }
};

function addPaymentToCycle(cycle: ICycle & Document, payment: IPayment) {
  const { _id, amount, status, bonusable } = payment;
  const sign = amount >= 0 ? "+" : "-";

  if (status === "fulfilled" && !bonusable) {
    cycle.total += amount;
    cycle.timeline.push(`total => ${sign} ${Math.abs(amount)} (${_id})`);
  }

  // if (status === "pending" && !bonusable) {
  //   cycle.pending += amount;
  //   cycle.timeline.push(`pending => ${sign} ${Math.abs(amount)} (${_id})`);
  // }
  if (status === "pending") {
    cycle.pending += amount;
    cycle.timeline.push(`pending => ${sign} ${Math.abs(amount)} (${_id})`);
  }

  if (status === "fulfilled" && bonusable) {
    cycle.bonus ??= 0;
    cycle.bonus += amount;

    if (cycle.bonus > -1) {
      cycle.timeline.push(`bonus => ${sign} ${Math.abs(amount)} (${_id})`);
    }

    if (cycle.bonus < 0) {
      cycle.timeline.push(`bonus => ${sign} ${Math.abs(amount - cycle.bonus)} (${_id})`);
      cycle.total += cycle.bonus;
      cycle.timeline.push(`total => ${sign} ${Math.abs(cycle.bonus)} (${_id})`);
      cycle.bonus = 0;
    }
  }
  cycle.payments.push(payment);
}

export const undoOrderPayment = async (order: IOrder, session: ClientSession) => {
  const target_city = order.target.city;

  assert(order.warehouse, `order ${order._id} warehouse not found`);
  const warehouse = await getWarehouseData(order.warehouse!._id);
  if (!warehouse) throw new Error(`warehouse ${order.warehouse!._id} not found for order ${order._id}`);

  const clientCycle = await getCurrentCycle("admin-to-client", [order.client._id], session);
  const adminCycle = await getCurrentCycle("warehouse-to-admin", [warehouse._id], session);
  const warehouseCycle = await getCurrentCycle("deliverer-to-warehouse", [order.deliverer!._id, warehouse._id], session);

  const warehousePayments = warehouseCycle.payments.filter(payment => payment.order?._id === order._id);
  const adminPayments = adminCycle.payments.filter(payment => payment.order?._id === order._id);
  const clientPayments = clientCycle.payments.filter(payment => payment.order?._id === order._id);

  if (!warehousePayments.length || !adminPayments.length || !clientPayments.length) {
    throw new ClientError("payment already fulfilled", "paiement déjà effectué");
  }

  warehousePayments.forEach(payment => {
    removePaymentFromCycle(warehouseCycle, payment);
  });

  adminPayments.forEach(payment => {
    removePaymentFromCycle(adminCycle, payment);
  });

  clientPayments.forEach(payment => {
    removePaymentFromCycle(clientCycle, payment);
  });

  await warehouseCycle.save({ session });
  await adminCycle.save({ session });
  await clientCycle.save({ session });
  // if client.referrer_client undoRewardReferrer
  // if client.tenant undoRewardTenant
};

function removePaymentFromCycle(cycle: ICycle & Document, payment: IPayment) {
  // BONUS WTF
  const { _id, amount, status } = payment;
  const sign = amount >= 0 ? "-" : "+";
  if (status === "fulfilled") {
    cycle.total -= amount;
    cycle.timeline.push(`total => ${sign} ${Math.abs(amount)} (${_id}) (undo)`); // hide ?
  }
  if (status === "pending") {
    cycle.pending -= amount;
    cycle.timeline.push(`pending => ${sign} ${Math.abs(amount)} (${_id})`); // hide ?
  }
  cycle.payments = cycle.payments.filter(pay => pay._id !== payment._id);
}

async function getFinalWarehousingFee(client_pack: string, item_ids: string[]) {
  const details: { [key: string]: any } = { items: 0 };
  let amount = 0;

  const items = await Item.find({ _id: { $in: item_ids } }, "timestamps.entered warehouse.city").lean();

  for (const item of items) {
    const warehousingFee = await getClientWarehousingFee(
      item.warehouse!.city,
      getDaysSince(item.timestamps.entered!),
      true,
      client_pack
    );
    amount += warehousingFee.fee;
    details["items"] += 1;
    details[warehousingFee._id] ??= 0;
    details[warehousingFee._id] += 1;
  }

  return { fee: amount, details };
}

async function getWarehousingPayment(order_id: string, client_id: string, client_pack: string, item_ids: string[]) {
  const details: { [key: string]: any } = { items: 0 };
  let amount = 0;

  const items = await Item.find({ _id: { $in: item_ids } }, "timestamps.entered warehouse.city").lean();

  for (const item of items) {
    const warehousingFee = await getClientWarehousingFee(
      item.warehouse!.city,
      getDaysSince(item.timestamps.entered!),
      true,
      client_pack
    );
    amount += warehousingFee.fee;
    details["items"] += 1;
    details[warehousingFee._id] ??= 0;
    details[warehousingFee._id] += 1;
  }

  return new Payment({
    type: "warehousing",
    amount: -amount,
    status: "fulfilled",
    description: "Items Delivered",
    order: { _id: order_id, client: { _id: client_id } },
    details,
    bonusable: true,
  });
}

export const chargeRefusalOrder = async (order: IOrder, session: ClientSession) => {
  const target_city = order.target.city;

  const client_pack = await getClientPack(order.client._id);

  assert(order.warehouse, `order ${order._id} warehouse not found`);
  const warehouse = await getWarehouseData(order.warehouse!._id);
  if (!warehouse) throw new Error(`warehouse ${order.warehouse!._id} not found for order ${order._id}`);

  const clientFee = await getClientRefusalFee(target_city, client_pack);
  const wareFee = await getWarehouseRefusalFee(warehouse.fees.warehouse.refusal, target_city);
  const delFee = await getWarehouseRefusalFee(warehouse.fees.deliverer.refusal, target_city);

  const clientCycle = await getCurrentCycle("admin-to-client", [order.client._id]);
  const adminCycle = await getCurrentCycle("warehouse-to-admin", [warehouse._id]);
  const warehouseCycle = await getCurrentCycle("deliverer-to-warehouse", [order.deliverer!._id, warehouse._id]);

  const paymentToClient = new Payment({
    type: "order",
    amount: 0 - clientFee.fee,
    status: "fulfilled",
    description: "Order Refused",
    order: { _id: order._id, client: { _id: order.client._id } },
    details: {
      city: target_city,
      condition: clientFee._id,
    },
    bonusable: true,
  });

  const paymentToAdmin = new Payment({
    type: "order",
    amount: 0 - wareFee.fee,
    status: "fulfilled",
    description: "Order Refused",
    order: { _id: order._id, client: { _id: order.client._id } },
    details: {
      city: target_city,
      fee: wareFee.fee,
    },
  });

  const paymentToWarehouse = new Payment({
    type: "order",
    amount: 0 - delFee.fee,
    status: "fulfilled",
    description: "Order Refused",
    order: { _id: order._id, client: { _id: order.client._id } },
    details: {
      city: target_city,
      fee: delFee.fee,
    },
  });

  addPaymentToCycle(clientCycle, paymentToClient);
  addPaymentToCycle(adminCycle, paymentToAdmin);
  addPaymentToCycle(warehouseCycle, paymentToWarehouse);

  await clientCycle.save({ session });
  await adminCycle.save({ session });
  await warehouseCycle.save({ session });
};
