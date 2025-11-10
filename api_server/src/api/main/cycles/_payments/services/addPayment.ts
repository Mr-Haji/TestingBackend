import { cycleType } from "@defs/cycle";
import Payment from "@models/Payment";
import { reqUser } from "@defs/request";
import { getCurrentCycle } from "@modulesA/cycles/utils";
import { ClientSession } from "mongoose";
import { validateClientID, validateWarehouseID } from "../utils";
import { validateAddPayment } from "../validation/add";
import AdminPayment from "@models/AdminPayment";
import ClientError from "@config/linked/errors/ClientError";

export const addPayment = async (data: any, user: reqUser, session: ClientSession) => {
  const fields = await validateAddPayment(data, user.role);

  const created_by = { _id: user._id, role: user.role, name: user.name };

  if (!fields.client_id && !fields.warehouse_id) {
    // if (!fields.file) {
    //   throw new ClientError("file is required", "Le fichier est requis");
    // }
    if (!fields.medium) {
      throw new ClientError("medium is required [cash / bank]", "Le moyen de paiement est requis [cash / bank]");
    }
    const status = user.role === "admin" ? "fulfilled" : fields.amount > 0 ? "fulfilled" : "draft";
    return await AdminPayment.create({
      status,
      created_by,
      type: "admin",
      amount: fields.amount,
      description: fields.description,
      // file: fields.file,
      medium: fields.medium,
    });
  }

  // const status = ["admin", "payman"].includes(user.role) ? "fulfilled" : "draft"; // warehouse invoices require payman validation
  const status = (() => {
    if (user.role === "warehouse") return "draft";
    if (user.role === "admin") return "fulfilled";
    if (fields.client_id && fields.amount < 1) return "fulfilled"; // if taking money from client
    if (fields.warehouse_id && fields.amount > -1) return "fulfilled"; // if taking money from warehouse
    return "draft";
  })();

  let type: cycleType;
  let arg: string;
  if (fields.client_id) {
    await validateClientID(fields.client_id);
    type = "admin-to-client";
    arg = fields.client_id;
  }
  if (fields.warehouse_id) {
    await validateWarehouseID(fields.warehouse_id);
    type = "warehouse-to-admin";
    arg = fields.warehouse_id;
  }

  const payment = new Payment({
    status,
    created_by,
    type: "other",
    amount: fields.amount,
    description: fields.description,
    bonus: fields.bonus,
  });

  const cycle = await getCurrentCycle(type!, [arg!], session);

  cycle.payments.push(payment);

  if (payment.status === "fulfilled") {
    payment.timestamps.fulfilled = new Date();
    const { _id, amount } = payment;
    const sign = amount < 0 ? "-" : "+";
    if (fields.bonus) {
      const previousBonus = cycle.bonus;
      cycle.bonus += amount;
      cycle.timeline.push(`bonus => ${sign} ${Math.abs(amount)} (${_id})`);
      cycle.markModified("bonus");
      if (cycle.bonus < 0) {
        throw new ClientError(
          `Client bonus cannot be below 0. Current value: ${previousBonus}`,
          `Le bonus du client ne peut pas être inférieur à 0. Valeur actuelle: ${previousBonus}`
        );
      }
    } else {
      cycle.total += amount;
      cycle.timeline.push(`total => ${sign} ${Math.abs(amount)} (${_id})`);
      cycle.markModified("total");
    }
  }

  cycle.markModified("payments");
  await cycle.save({ session });

  return payment;
};
