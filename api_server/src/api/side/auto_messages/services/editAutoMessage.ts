import ClientError from "@config/linked/errors/ClientError";
import { validateEditAutoMessage } from "../validation/edit";
import AutoMessage from "@models/AutoMessage";

export const editAutoMessage = async (id: string, data: any) => {
  const autoMessage = await AutoMessage.findOne({ _id: id });
  if (!autoMessage) throw new ClientError(`message ${id} not found`);

  const fields = await validateEditAutoMessage(data);

  if (typeof fields.active === "boolean") {
    autoMessage.active = fields.active;
  }

  if (fields.text) {
    autoMessage.text = fields.text;

    if (fields.media === null && autoMessage.media) {
      autoMessage.media = undefined;
    }
  }

  if (fields.media) {
    autoMessage.media = fields.media;
  }

  if (typeof fields.target === "object") {
    autoMessage.target = { ...autoMessage.target, ...fields.target };
  }

  await autoMessage.save();
  return autoMessage;
};
