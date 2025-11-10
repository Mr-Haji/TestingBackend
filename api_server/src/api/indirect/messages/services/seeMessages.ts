import ClientError from "@linked/errors/ClientError";
import { reqUser } from "@defs/request";
import { getDocument } from "../utils";
import { validateSeeMessages } from "../validation/edit";

export const seeMessages = async (id: string, data: any, user: reqUser) => {
  const { document } = await getDocument(id);

  if (!document) {
    throw new ClientError(`Document not found`, `Document introuvable`);
  }

  const fields = await validateSeeMessages(data);

  const nLost = [];
  const nFound = [];
  const nModified = [];
  let modified = false;

  for (const id of fields.messages) {
    const index = document.messages!.findIndex(msg => msg._id === id);
    if (index === -1) {
      nLost.push(id);
      continue;
    }

    nFound.push(id);

    const alreadySeen = document.messages![index].seen.some(us => us.user._id === user._id);

    if (alreadySeen) continue;

    nModified.push(id);

    document.messages![index].seen.push({ user: { _id: user._id }, date: new Date() });
  }

  if (nModified.length) {
    document.markModified("messages");
    await document.save();
  }
  return { nLost, nFound, nModified };
};


export const doneMessages = async (id: string, data: any, user: reqUser) => {
  const { document } = await getDocument(id);

  if (!document) {
    throw new ClientError(`Document not found`, `Document introuvable`);
  }
  const messageLength = document.messages && document.messages!.length;
  if (messageLength) {
    document.messages![messageLength - 1].markAsDone = true;;
  }
  document.markModified("messages");
  await document.save();
  return {};
};

export const thumbsMessages = async (id: string, messageId: string, data: any, user: reqUser) => {
  const { document } = await getDocument(id);
  if (!document) {
    throw new ClientError(`Document not found`, `Document introuvable`);
  }
  const messageLength = document.messages && document.messages!.length;
  if (messageLength) {
    const message = document.messages?.find(msg => msg._id == messageId);
    message && (message.thumbs = data.selectedThumbs);
  }
  document.markModified("messages");
  await document.save();
  return {};
};