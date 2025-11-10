import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureSession, ensureUser } from "@config/utils/misc";
import { handler } from "@defs/request";
import { getTickets } from "../services/getTickets";
import { createTicket } from "../services/createTicket";
import { editTicket } from "../services/editTicket";

export const getTicketsController: handler = async (req, res) => {
  req.purpose = "Get Tickets";
  const user = ensureUser(req.user);
  const tickets = await getTickets(req.qFilter, req.qOptions, user);
  const resp = new HttpSuccess({ data: tickets }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getTicketController: handler = async (req, res) => {
  req.purpose = "Get Ticket";
  const user = ensureUser(req.user);
  const tickets = await getTickets({ _id: req.params.id }, { limit: 1 }, user);
  const ticket = tickets[0];
  const resp = new HttpSuccess({ data: ticket }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const createTicketController: handler = async (req, res) => {
  req.purpose = "Create Ticket";
  const data = req.body;
  const user = ensureUser(req.user);

  const ticket = await createTicket(data, user);
  const resp = new HttpSuccess({ data: ticket }, req.purpose, 201);

  res.status(resp.status).json(resp.payload);
};

export const editTicketController: handler = async (req, res) => {
  req.purpose = "Edit Ticket";
  const id = req.params.id;
  const data = req.body;
  const user = ensureUser(req.user);

  const ticket = await editTicket(id, data, user);
  const resp = new HttpSuccess({ data: ticket }, req.purpose, 202);

  res.status(resp.status).json(resp.payload);
};
