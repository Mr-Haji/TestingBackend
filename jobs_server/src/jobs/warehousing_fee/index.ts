import Item from "@models/Item";
import Payment from "@models/Payment";
import { addPaymentToCycle, getClientWarehousingFee, getCurrentCycle, getDaysSince } from "./utils";
import { ClientSession, startSession } from "mongoose";
import Run from "@models/Run";
import { getClientPack } from "../../config/linked/utils";

export const chargeWarehousingFee = async (manual?: boolean) => {
  const job_name = "warehousing_fee";
  const trigger = manual ? "manual" : "auto";
  let success = true;
  let session: ClientSession | undefined;
  let logs: string | undefined;

  console.log(`Job running: ${job_name}`);

  try {
    session = await startSession();
    const items = await Item.find({
      // @ts-ignore
      status: { $nin: ["delivered", "undergoing transfer", "returned", "awaiting pickup", "undergoing pickup"] },
    }).lean();

    const clients_charges: {
      [client_id: string]: {
        item_ids: string[];
        fee_ids: string[];
        total: number;
        client_id: string;
        pack?: string;
      };
    } = {};

    for (const item of items) {
      clients_charges[item.client._id] ??= { item_ids: [], fee_ids: [], total: 0, client_id: item.client._id };
      clients_charges[item.client._id].pack ??= await getClientPack(item.client._id);

      const warehousingFee = await getClientWarehousingFee(
        item.warehouse!.city,
        getDaysSince(item.timestamps.entered!),
        false,
        clients_charges[item.client._id].pack!
      );

      clients_charges[item.client._id].item_ids.push(item._id);
      clients_charges[item.client._id].fee_ids.push(warehousingFee._id);
      clients_charges[item.client._id].total += warehousingFee.fee;
    }

    session.startTransaction();
    for (const { item_ids, total, client_id, fee_ids } of Object.values(clients_charges)) {
      const payment = new Payment({
        type: "warehousing",
        amount: -total,
        status: "fulfilled",
        description: "Items Warehousing",
        details: { items: item_ids.length, item_ids, fee_ids },
        bonusable: true,
      });
      const currentCycle = await getCurrentCycle("admin-to-client", [client_id]);
      // @ts-ignore
      addPaymentToCycle(currentCycle, payment);
      await currentCycle.save({ session });
    }

    await session.commitTransaction();
  } catch (error: any) {
    success = false;
    logs = error.toString();
  } finally {
    session?.endSession();
    await Run.create({ job_name, success, trigger, logs });
  }

  console.log(`Job successful: ${job_name}`);
};
