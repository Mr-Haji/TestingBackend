import { reqUser } from "@defs/request";
import { ClientSession } from "mongoose";
import Container from "@models/Container";
import ClientError from "@linked/errors/ClientError";
import { validateEditContainer } from "../validation/edit";
import { handleResolvedContainer, releaseContainerTransfers } from "../utils";
import { createEvent } from "@config/utils/misc";

export const editContainer = async (
  id: string,
  data: any,
  user: reqUser,
  session: ClientSession,
  internalData?: { event: string; related?: string; last_transfer_id?: string }
) => {
  const container = await Container.findOne({ _id: id });
  if (!container) {
    throw new ClientError("Container not found", "Conteneur introuvable");
  }

  if (["resolved", "discarded"].includes(container.status)) {
    throw new ClientError(`Container cannot be edited`, `Le conteneur ne peut pas être modifié`);
  }

  const fields = await validateEditContainer(
    data,
    container.status,
    user.role,
    container.from_warehouse._id === user.warehouse?._id
  );

  if (fields.status === "pending") {
    container.status = "pending";
    container.events = container.events!.filter(event => !event.en.includes("Container sent"));
  }

  if (fields.status === "sent") {
    container.status = "sent";
    container.events!.push(createEvent(user, "Container sent", "Conteneur envoyé"));
  }

  if (fields.status === "discarded") {
    await releaseContainerTransfers(container._id, user, session);
    container.status = "discarded";
    container.events!.push(createEvent(user, "Container discarded", "Conteneur rejeté"));
  }

  if (fields.status === "arrived") {
    container.status = "arrived";
    container.events!.push(createEvent(user, "Container arrived", "Conteneur arrivé"));
  }

  if (fields.status === "resolved") {
    const missingItems = await handleResolvedContainer(container._id, user, session);

    if (missingItems > 0) {
      container.status = "resolved with problems";
    } else {
      container.status = "resolved";
    }

    container.events!.push(createEvent(user, "Container resolved", "Conteneur résolu"));
  }

  return await container.save({ session });
};
