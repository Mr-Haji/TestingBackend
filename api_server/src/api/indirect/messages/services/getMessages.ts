import ClientError from "@linked/errors/ClientError";
import { QueryOptions } from "mongoose";
import { getDocument } from "../utils";

export const getMessages = async (doc_id: string, options?: QueryOptions) => {
  let limit = options?.limit || 15;

  const { document } = await getDocument(doc_id, { projection: { messages: { $slice: limit * -1 } } });

  if (!document) {
    throw new ClientError(`Document not found`, `Document introuvable`);
  }

  return document.messages!;
};
