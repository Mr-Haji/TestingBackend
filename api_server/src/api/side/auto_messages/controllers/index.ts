import HttpSuccess from "@config/linked/http/HttpSuccess";
import { handler } from "@defs/request";
import { getAutoMessages } from "../services/getAutoMessages";
import { createAutoMessage } from "../services/createAutoMessage";
import { editAutoMessage } from "../services/editAutoMessage";
import { deleteAutoMessage } from "../services/deleteAutoMessage";

export const getAutoMessagesController: handler = async (req, res) => {
  req.purpose = "Get Auto Messages";
  const supportCaetgories = await getAutoMessages(req.qFilter, req.qOptions);
  const resp = new HttpSuccess({ data: supportCaetgories }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getAutoMessageController: handler = async (req, res) => {
  req.purpose = "Get Auto Message";
  const supportCategories = await getAutoMessages({ _id: req.params.id }, { limit: 1 });
  const autoMessage = supportCategories[0];
  const resp = new HttpSuccess({ data: autoMessage }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const createAutoMessageController: handler = async (req, res) => {
  req.purpose = "Create Auto Message";
  const autoMessage = await createAutoMessage(req.body);
  const resp = new HttpSuccess({ data: autoMessage }, req.purpose, 201);
  res.status(resp.status).json(resp.payload);
};

export const editAutoMessageController: handler = async (req, res) => {
  req.purpose = "Edit Auto Message";
  const autoMessage = await editAutoMessage(req.params.id, req.body);
  const resp = new HttpSuccess({ data: autoMessage }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const deleteAutoMessageController: handler = async (req, res) => {
  req.purpose = "Delete Auto Message";
  const autoMessage = await deleteAutoMessage(req.params.id);
  const resp = new HttpSuccess({ data: autoMessage }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

// export const getMatchinAutoMessagesController: handler = async (req, res) => {
//   req.purpose = "Get Matching Auto Message";
//   const page_path: string = (req.query.page_path as string) || "/";
//   const user = ensureUser(req.user);
//   const banners = await getMatchingAutoMessages(user, status, page_path);
//   const resp = new HttpSuccess({ data: banners }, req.purpose);
//   res.status(resp.status).json(resp.payload);
// };
