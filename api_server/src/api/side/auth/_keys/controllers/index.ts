import { handler } from "@defs/request";

import { ensureUser } from "@config/utils/misc";
import { getKeys } from "../services/getKeys";
import HttpSuccess from "@linked/http/HttpSuccess";
import { createKey } from "../services/createKey";
import { delKey } from "../services/delKey";

export const getKeysController: handler = async (req, res) => {
  req.purpose = "Get Api Key";
  const user = ensureUser(req.user);

  const keys = await getKeys(user);

  const resp = new HttpSuccess({ data: keys }, req.purpose);

  return res.json(resp.payload);
};

export const createKeyController: handler = async (req, res) => {
  req.purpose = "Generate Api Key";
  const data = req.body;
  const user = ensureUser(req.user);
  const key = await createKey(data, user);

  const resp = new HttpSuccess({ data: key }, req.purpose);

  return res.status(201).json(resp.payload);
};

export const delKeyController: handler = async (req, res) => {
  req.purpose = "Delete Api Key";
  const id = req.params.id;
  const user = ensureUser(req.user);

  const key = await delKey(id, user);

  const resp = new HttpSuccess({ data: key }, req.purpose);
  return res.status(200).json(resp.payload);
};
