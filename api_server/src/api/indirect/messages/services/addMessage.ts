import ClientError from "@linked/errors/ClientError";
import { reqUser } from "@defs/request";
import Message from "@models/Message";
import { validateAddMessage } from "../validation/add";
import { getDocument } from "../utils";
import { ITicket } from "../../../../config/linked/types/ticket";
import { IOrder } from "@defs/order";
import User from "@models/User";
import { getMatchingAutoMessages } from "@modulesB/auto_messages/services/getMatchingAutoMessages";
import { IAutoMessage } from "@defs/auto_message";
import { IMessage } from "@defs/message";

export const addMessage = async (id: string, data: any, user: reqUser) => {
  const { document, model } = await getDocument(id);

  if (!document) {
    throw new ClientError(`Document not found`, `Document introuvable`);
  }

  const fields = await validateAddMessage(data);

  const message = new Message({
    internal: fields.internal || false,
    user: {
      _id: user._id,
      role: user.role,
      name: user.name,
      image: user.image,
      client: user.role === "client" ? { brand: user.client.brand } : undefined,
    },
    text: fields.text,
    category: fields.category,
    sub_category: fields.sub_category,
    seen: [{ user: { _id: user._id }, date: new Date() }],
  });

  if (fields.media?.kind === "image") {
    message.media = {
      kind: "image",
      // link: await useImage(fields.media.link, "msg", user._id),
      link: fields.media.link, // just keep in temp
    };
  }

  if (fields.media?.kind === "audio") {
    message.media = {
      kind: "audio",
      // link: await useImage(fields.media.link, "msg_audio", user._id),
      link: fields.media.link, // just keep in temp
    };
  }

  document.messages!.push(message);

  if (model === "tickets" && user.role === "followup") {
    (document as ITicket).followup = { _id: user._id, name: user.name, phone: user.phone, image: user.image };
  }

  const supportedModels = ["orders", "tickets", "purges", "pickups"];

  //Send message automatically to client
  if (supportedModels.includes(model) && user.role === "client") {
    await addAutoMessageByFollowup(document as IOrder, message, model);
  }

  if (user.role === "client") {
    document.timestamps.last_client_message = new Date();
    document.timestamps.last_staff_message = new Date(Date.now() * 2);
  } else {
    document.timestamps.last_staff_message = new Date();
    document.timestamps.last_client_message = new Date(Date.now() * 2);
  }

  if (user.role === "client" && document.status === "closed") {
    document.status = "opened";
  }

  await document.save();
  return message;
};

function modelToPage(model: string) {
  switch (model) {
    case "orders":
      return "/orders";
    case "tickets":
      return "/tickets";
    case "purges":
      return "/purges";
    case "pickups":
      return "/pickups";
    default:
      return undefined;
  }
}

async function addAutoMessageByFollowup(document: IOrder, message: IMessage, model: string) {
  // Disable auto message for internal messages
  if (message.internal) return;

  //Send auto message
  const order = document;
  const text = message.text;
  const page = modelToPage(model);
  let statusFilter = model === "orders" ? (order.refused ? "refused" : order.status) : undefined;

  const autoMessages: IAutoMessage[] = await getMatchingAutoMessages(text, statusFilter, page);
  if (autoMessages.length) {
    const users = await User.find({ role: "followup" }, null, null).lean();
    const randomUserIndex = Math.floor(Math.random() * users.length);
    const randomFolowupUser = users[randomUserIndex];
    const randomMessageIndex = Math.floor(Math.random() * autoMessages.length);
    const autoMessage = autoMessages[randomMessageIndex];

    const followupMessage = new Message({
      user: {
        _id: randomFolowupUser._id,
        role: randomFolowupUser.role,
        name: randomFolowupUser.name,
      },
      text: autoMessage.text,
      seen: [{ user: { _id: randomFolowupUser._id }, date: new Date() }],
    });

    if (autoMessage.media) {
      followupMessage.media = autoMessage.media;
    }

    document.messages?.push(followupMessage);
  }
}
