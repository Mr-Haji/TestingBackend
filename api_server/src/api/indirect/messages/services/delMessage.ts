import ClientError from "@linked/errors/ClientError";
import { clearImage } from "../../../../config/utils/image";
import { getDocument } from "../utils";

export const delMessage = async (doc_id: string, message_id: string) => {
  const { document } = await getDocument(doc_id);
  if (!document) {
    throw new ClientError(`Document not found`, `Document introuvable`);
  }

  const nDeleted: string[] = [];
  const removeImages: string[] = [];
  document.messages = document.messages!.filter(msg => {
    if (msg._id !== message_id) return true;
    nDeleted.push(message_id);
    if (msg.media?.kind === "image") {
      removeImages.push(msg.media.link);
    }
    return false;
  });

  if (nDeleted.length) {
    document.markModified("messages");
    await document.save();
    // update last sent timestamp?
  }

  removeImages.forEach(clearImage);

  return { nDeleted };
};
