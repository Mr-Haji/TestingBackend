import ClientError from "@linked/errors/ClientError";
import { reqUser } from "@defs/request";
import Cycle from "@models/Cycle";
import { ClientSession } from "mongoose";
import { handlePaidCycle } from "../utils";
import { validateEditCycle } from "../validation/edit";

export const editCycle = async (id: string, data: any, user: reqUser, session: ClientSession) => {
  const cycle = await Cycle.findOne({ _id: id });

  if (!cycle) {
    throw new ClientError("cycle not found", "cycle introuvable");
  }

  // if (cycle.status === "paid") {
  //   throw new ClientError("Cannot edit Payment Cycle that has been 'paid'", "Paiement déjà effectué");
  // }

  const fields = await validateEditCycle(data, user.role, cycle.status, cycle.from.account);

  if (fields.status && fields.total && fields.total !== cycle.total) {
    throw new ClientError(
      "Payment total not synchronized with backend. Refresh page",
      "Total de paiement non synchronisé avec le backend. Actualiser la page"
    );
  }

  if (fields.status === "paid") {
    await handlePaidCycle(cycle, session);
    cycle.status = fields.status;
  }

  if (fields.status === "sent") {
    cycle.status = fields.status;
  }

  if (fields.payment_info) {
    cycle.payment_info = fields.payment_info;
  }

  if (fields.update_acknowledged && cycle.to.account === "client") {
    cycle.to.client.bank.update_acknowledged = fields.update_acknowledged;
    cycle.markModified("to.client.bank.update_acknowledged");
  }

  return await cycle.save({ session });
};
