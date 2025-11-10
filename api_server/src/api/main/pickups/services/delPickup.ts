import ClientError from "@linked/errors/ClientError";
import { reqUser } from "@defs/request";
import Pickup from "@models/Pickup";
import { ClientSession } from "mongoose";
import { editPickup } from "./editPickup";

export const delPickup = async (id: string, user: reqUser, session: ClientSession) => {
  let pickup = await Pickup.findOne({ _id: id });
  if (!pickup) throw new ClientError(`pickup ${id} not found`, `ramassage ${id} introuvable`);
  if (pickup.status !== "cancelled") {
    pickup = await editPickup(id, { status: "cancelled" }, user, session, { event: `Pickup Deleted` });
    if (!pickup)
      throw new ClientError(
        `Could not delete pickup, Must be cancelled first`,
        `Impossible de supprimer le ramassage, Il doit être annulé d'abord`
      );
  }
  pickup.deleted = true;
  await pickup.save({ session });
};
