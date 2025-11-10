import { IPickup } from "@defs/pickup";
import { ICycle } from "@defs/cycle";
import { IPayment } from "@defs/payment";
import User from "@models/User";
import Payment from "@models/Payment";
import { getCurrentCycle } from "@modulesA/cycles/utils";
import { getClientPickupFee, getWarehousePickupFee } from "@modulesB/fees/utils";
import { ClientSession, Document } from "mongoose";
import { getClientPack } from "../../../../config/linked/utils";
import { IWarehouse } from "../../../../config/linked/types/warehouse";

export const createPickupPayments = async (pickup: IPickup, session: ClientSession) => {
  if (pickup.type === "free" && !pickup.packaging_type) return;

  const warehouse = await getPickupWarehouse(pickup.target?.city, pickup.warehouse?._id);

  const clientCycle = await getCurrentCycle("admin-to-client", [pickup.client._id], session);
  const adminCycle = await getCurrentCycle("warehouse-to-admin", [warehouse._id], session);

  if (pickup.type === "paid") {
    const items = pickup.items!;
    const client_pack = await getClientPack(pickup.client._id);
    const target_city = pickup.target.city;
    const clientFee = await getClientPickupFee(warehouse.city, target_city, items.length, client_pack);
    const wareFee = await getWarehousePickupFee(warehouse.fees.warehouse.pickup, target_city);
    const delFee = await getWarehousePickupFee(warehouse.fees.deliverer.pickup, target_city);
    const warehouseCycle = await getCurrentCycle("deliverer-to-warehouse", [pickup.deliverer!._id, warehouse._id], session);

    const paymentToClient = new Payment({
      type: "pickup",
      amount: -clientFee.fee,
      status: "fulfilled",
      description: "Pickup Completed",
      pickup: { _id: pickup._id, client: { _id: pickup.client._id } },
      details: {
        city: target_city,
        fee: clientFee.fee,
        items: items.length,
        condition: clientFee._id,
      },
      bonusable: true,
    });

    const paymentToAdmin = new Payment({
      type: "pickup",
      amount: -wareFee.fee,
      status: "fulfilled",
      description: "Pickup Completed",
      pickup: { _id: pickup._id, client: { _id: pickup.client._id } },
      details: {
        city: target_city,
        fee: wareFee.fee,
      },
    });

    const paymentToWarehouse = new Payment({
      type: "pickup",
      amount: -delFee.fee,
      status: "fulfilled",
      description: "Pickup Completed",
      pickup: { _id: pickup._id, client: { _id: pickup.client._id } },
      details: {
        city: target_city,
        fee: delFee.fee,
      },
    });

    addPaymentToCycle(clientCycle, paymentToClient);
    addPaymentToCycle(adminCycle, paymentToAdmin);
    addPaymentToCycle(warehouseCycle, paymentToWarehouse);

    await warehouseCycle.save({ session });
  }

  if (pickup.needs_packaging) {
    const items_count = pickup.items!.length;
    const packaging_type = pickup.packaging_type;
    const packaging_fee = findPackagingFee(warehouse.fees.warehouse.packaging, packaging_type);
    const amount = items_count * packaging_fee.fee;

    const paymentToClient2 = new Payment({
      type: "pickup",
      amount: -amount,
      status: "fulfilled",
      description: `Pickup Packaging (type ${packaging_type}; ${items_count} items)`,
      pickup: { _id: pickup._id, client: { _id: pickup.client._id } },
      details: {
        items: items_count,
        packaging_fee: packaging_fee.fee,
        fee_id: packaging_fee._id,
        packaging_type,
      },
      bonusable: true,
    });

    // const paymentToAdmin2 = new Payment({
    //   type: "pickup",
    //   amount: -amount,
    //   status: "fulfilled",
    //   description: `Pickup Packaging (type ${packaging_type}; ${items_count} items)`,
    //   pickup: { _id: pickup._id, client: { _id: pickup.client._id } },
    //   details: {
    //     items: items_count,
    //     packaging_fee: packaging_fee.fee,
    //     fee_id: packaging_fee._id,
    //     packaging_type,
    //   },
    // });

    addPaymentToCycle(clientCycle, paymentToClient2);
    // addPaymentToCycle(adminCycle, paymentToAdmin2);
  }

  await clientCycle.save({ session });
  await adminCycle.save({ session });
};

function addPaymentToCycle(cycle: ICycle & Document, payment: IPayment) {
  const { _id, amount, status, bonusable } = payment;
  const sign = amount >= 0 ? "+" : "-";

  if (status === "fulfilled" && !bonusable) {
    cycle.total += amount;
    cycle.timeline.push(`total => ${sign} ${Math.abs(amount)} (${_id})`);
  }

  if (status === "pending" && !bonusable) {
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

async function getPickupWarehouse(city?: string, warehouse_id?: string) {
  const filter: { [key: string]: any } = { role: "warehouse" };

  if (warehouse_id) filter["warehouse._id"] = warehouse_id;
  if (city) filter["$or"] = [{ "warehouse.city": city }, { "warehouse.working_cities": city }];

  const user = await User.findOne(filter);
  if (user) return user.warehouse!;
  throw new Error(`no warehouse for city ${city}`);
}

function findPackagingFee(packaging_fees: IWarehouse["fees"]["warehouse"]["packaging"], packaging_type?: string) {
  if (!packaging_type) return { _id: "no_type", fee: 0 };
  const match = packaging_fees.conditions.find(cond => cond.type === packaging_type);
  if (!match) return { _id: "_default", fee: packaging_fees._default };
  return { _id: match._id, fee: match.fee };
}
