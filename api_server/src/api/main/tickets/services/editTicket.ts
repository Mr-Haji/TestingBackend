import ClientError from "../../../../config/linked/errors/ClientError";
import Ticket from "../../../../config/linked/models/Ticket";
import { reqUser } from "../../../../config/linked/types/request";
import { createEvent } from "../../../../config/utils/misc";
import { validateEditTicket } from "../validation/edit";

export const editTicket = async (id: string, data: any, user: reqUser) => {
  const ticket = await Ticket.findOne({ _id: id });
  if (!ticket) {
    throw new ClientError(`Ticket ${id} not found`, `Ticket ${id} non trouvée`);
  }

  const fields = await validateEditTicket(data, ticket.status, user.role);

  if (Array.isArray(fields.tags)) {
    let currentTags = ticket.tags || [];
    // check removed tags
    for (const tag of ticket.tags || []) {
      if ((fields.tags as unknown as string[]).includes(tag.color)) continue;
      // if not included in the new list get rid of it
      if (!["admin", "followup", "bot"].includes(user.role)) {
        throw new ClientError(`tag cannot be removed`);
      }
      currentTags = currentTags.filter(currentTag => currentTag.color !== tag.color);
    }

    // if not present in old list add it
    for (const tag of fields.tags! as unknown as string[]) {
      const isNew = !ticket.tags?.find(currentTag => currentTag.color === tag);
      if (!isNew) continue;
      currentTags.push({ color: tag, date: new Date() });
    }
    ticket.tags = currentTags;
  }

  if (fields.support_request) {
    const created_by = { _id: user._id, role: user.role, name: user.name };
    ticket.support_requests = ticket.support_requests || [];
    ticket.support_requests.push({ ...fields.support_request, created_by });
  }

  if (fields.title) {
    ticket.title = fields.title;
    ticket.events ??= [];
    ticket.events.push(createEvent(user, `Title updated`, `Titre modifié`));
  }

  if (fields.status) {
    ticket.status = fields.status;
    ticket.events ??= [];
    ticket.events.push(createEvent(user, `Status updated to '${fields.status}'`, `Statut modifié à '${fields.status}'`));
  }

  if (user.role === "followup" && ticket.followup?._id !== user._id) {
    ticket.followup = {
      _id: user._id,
      name: user.name,
      phone: user.phone,
      image: user.image,
    };
  }

  await ticket.save();

  return ticket;
};
