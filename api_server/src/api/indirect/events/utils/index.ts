import Order from "@models/Order";
import Transfer from "@models/Transfer";
import Pickup from "@models/Pickup";
import Container from "@models/Container";
import Item from "@models/Item";
import ClientError from "@linked/errors/ClientError";
import { QueryOptions } from "mongoose";
import Ticket from "../../../../config/linked/models/Ticket";

export const getDocument = async (id: string, options?: QueryOptions) => {
  // let projection = !options?.projection ? "events" : undefined;
  if (id.startsWith("or")) {
    return { document: await Order.findOne({ _id: id }, undefined, options).select("events"), model: "orders" };
  }
  if (id.startsWith("tr")) {
    return { document: await Transfer.findOne({ _id: id }, undefined, options).select("events"), model: "transfers" };
  }
  if (id.startsWith("pi")) {
    return { document: await Pickup.findOne({ _id: id }, undefined, options).select("events"), model: "pickups" };
  }
  if (id.startsWith("co")) {
    return { document: await Container.findOne({ _id: id }, undefined, options).select("events"), model: "containers" };
  }
  if (id.startsWith("it")) {
    return { document: await Item.findOne({ _id: id }, undefined, options).select("events"), model: "items" };
  }
  if (id.startsWith("ti")) {
    return { document: await Ticket.findOne({ _id: id }, undefined, options).select("events"), model: "tickets" };
  }
  throw new ClientError(`invalid route`, `route invalide`);
};
