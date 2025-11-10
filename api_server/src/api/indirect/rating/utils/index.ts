import Order from "@models/Order";
import Pickup from "@models/Pickup";
import ClientError from "@linked/errors/ClientError";
import { QueryOptions } from "mongoose";
import Ticket from "../../../../config/linked/models/Ticket";
import Purge from "@models/Purge";

export const getDocument = async (id: string, options?: QueryOptions) => {
  // let projection = !options?.projection ? "events" : undefined;
  if (id.startsWith("or")) {
    return { document: await Order.findOne({ _id: id }, undefined, options).select("rating"), model: "orders" };
  }
  if (id.startsWith("pi")) {
    return { document: await Pickup.findOne({ _id: id }, undefined, options).select("rating"), model: "pickups" };
  }
  if (id.startsWith("ti")) {
    return { document: await Ticket.findOne({ _id: id }, undefined, options).select("rating"), model: "tickets" };
  }
  if (id.startsWith("pu")) {
    return {document: await Purge.findOne({ _id: id }, undefined, options).select("rating"), model: "purges"};
  }
  throw new ClientError(`invalid route`, `route invalide`);
};
