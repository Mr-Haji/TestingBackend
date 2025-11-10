import { model, Document } from "mongoose";
import { IPickup, pickupSchema } from "../types/pickup";
import { ITicket, ticketSchema } from "../types/ticket";
import { getFmtTimeline } from "../utils";

ticketSchema.pre("save", function () {
  const ticket: ITicket & Document = this;
  const changes = ticket.getChanges();

  const new_status = changes["$set"]?.status;
  if (!new_status) return;

  ticket.timestamps.updated = new Date();

  switch (new_status) {
    case "opened":
      ticket.timestamps.opened = new Date();
      break;
    case "closed":
      ticket.timestamps.closed = new Date();
      break;
    case "stalled":
      ticket.timestamps.stalled = new Date();
      break;
    case "urgent":
      ticket.timestamps.affirmed = new Date();
      break;
    default:
      break;
  }
});

const Ticket = model<ITicket>("ticket", ticketSchema);

export default Ticket;
