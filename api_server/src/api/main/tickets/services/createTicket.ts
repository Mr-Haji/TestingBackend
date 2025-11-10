import assert from "assert";
import Ticket from "../../../../config/linked/models/Ticket";
import { reqUser } from "../../../../config/linked/types/request";
import { TICKET_API_VERSION } from "../../../../config/linked/types/ticket";
import { createEvent, getDocumentClient } from "../../../../config/utils/misc";
import { getClientFollowup } from "../utils";
import { validateCreateTicket } from "../validation/create";

export const createTicket = async (data: any, user: reqUser) => {
  assert(user.role === "client");
  const fields = await validateCreateTicket(data);

  const ticket = new Ticket({
    title: fields.title,
    status: "opened",
    messages: [],
    client: await getDocumentClient(user),
    events: [createEvent(user, "Ticket Created", "Ticket Créé")],
    api_version: TICKET_API_VERSION,
  });

  ticket.timestamps.opened = ticket.timestamps.created;

  const assigned_followup = await getClientFollowup(user.client._id);

  if (assigned_followup) {
    ticket.followup = assigned_followup;
  }

  await ticket.save();
  return ticket;
};
