import ClientError from "@linked/errors/ClientError";
import { reqUser } from "@defs/request";
import Transfer from "@models/Transfer";
import { ClientSession } from "mongoose";
import { editTransfer } from "./editTransfer";

export const delTransfer = async (id: string, user: reqUser, session: ClientSession) => {
  let transfer = await Transfer.findOne({ _id: id });
  if (!transfer) throw new ClientError(`transfer ${id} not found`, `transfert ${id} introuvable`);
  if (transfer.status !== "cancelled") {
    transfer = await editTransfer(id, { status: "cancelled" }, user, session);
  }
  transfer.deleted = true;
  await transfer.save({ session });
};
