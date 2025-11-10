import { reqUser } from "@defs/request";
import { FilterQuery, QueryOptions } from "mongoose";
import { processRawTickets, processTicketFilter } from "../utils/processing";
import { ITicket } from "@defs/ticket";
import Ticket from "@models/Ticket";

export const getTickets = async (
  filter: FilterQuery<ITicket> = {},
  options: QueryOptions = {},
  user: reqUser,
  skipFilters?: boolean
) => {
  options.projection ??= { events: { $slice: -1 }, messages: { $slice: -1 } };

  // options.sort ??= { "timestamps.updated": -1 };

  if (!skipFilters) {
    filter = await processTicketFilter(filter, user);
  }

  const tickets = await Ticket.find(filter, undefined, options).lean();
  return await processRawTickets(tickets, user);
};
