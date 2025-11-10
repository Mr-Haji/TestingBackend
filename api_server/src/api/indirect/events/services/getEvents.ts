import ClientError from "@linked/errors/ClientError";
import { QueryOptions } from "mongoose";
import { getDocument } from "../utils";

export const getEvents = async (doc_id: string, options?: QueryOptions) => {
  let limit = options?.limit || 15;

  const { document, model } = await getDocument(doc_id, { projection: { events: { $slice: ["$events", limit * -1] } } });

  if (!document) {
    throw new ClientError(`Document not found`, `Document introuvable`);
  }

  return document.events;
};
