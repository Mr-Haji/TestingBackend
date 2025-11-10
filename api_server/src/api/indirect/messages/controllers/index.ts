import HttpSuccess from "@linked/http/HttpSuccess";
import { ensureUser } from "@config/utils/misc";

import { handler } from "@defs/request";
import { addMessage } from "../services/addMessage";
import { delMessage } from "../services/delMessage";
import { getMessages } from "../services/getMessages";
import { doneMessages, seeMessages, thumbsMessages } from "../services/seeMessages";

export const addMessageController: handler = async (req, res) => {
  req.purpose = "Add Message";
  const id = req.params.id;
  const data = req.body;
  const user = ensureUser(req.user);

  const message = await addMessage(id, data, user);

  const resp = new HttpSuccess({ data: message }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const seeMessagesController: handler = async (req, res) => {
  req.purpose = "See Messages";

  const id = req.params.id;
  const data = req.body;
  const user = ensureUser(req.user);

  const stats = await seeMessages(id, data, user);

  const resp = new HttpSuccess({ data: stats }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const doneMessagesController: handler = async (req, res) => {
  req.purpose = "done Messages";

  const id = req.params.id;
  const data = req.body;
  const user = ensureUser(req.user);

  const stats = await doneMessages(id, data, user);

  const resp = new HttpSuccess({ data: stats }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const thumbsMessageController: handler = async (req, res) => {
  req.purpose = "thumbs Messages";

  const id = req.params.id;
  const messageId = req.params.messageId;

  const data = req.body;
  const user = ensureUser(req.user);

  const stats = await thumbsMessages(id,messageId, data, user);

  const resp = new HttpSuccess({ data: stats }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const delMessageController: handler = async (req, res) => {
  req.purpose = "Delete Message";
  const id = req.params.id;
  const id_2 = req.params.id_2;

  const stats = await delMessage(id, id_2);

  const resp = new HttpSuccess({ data: stats }, req.purpose, 202);
  res.status(resp.status).json(resp.payload);
};

export const getMessagesController: handler = async (req, res) => {
  req.purpose = "Get Messages";
  const id = req.params.id;
  const messages = await getMessages(id, req.qOptions);

  const resp = new HttpSuccess({ data: messages }, req.purpose);
  res.status(resp.status).json(resp.payload);
};
