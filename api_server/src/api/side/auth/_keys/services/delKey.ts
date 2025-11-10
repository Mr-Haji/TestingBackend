import ClientError from "@linked/errors/ClientError";
import { reqUser } from "@defs/request";
import ApiKey from "@models/ApiKey";

export const delKey = async (id: string, user: reqUser) => {
  const apikey = await ApiKey.findOne({ _id: id, "user._id": user._id });
  if (!apikey) throw new ClientError(`api key ${id} not found`, `clé api ${id} introuvable`);

  await apikey.remove();

  return apikey;
};
