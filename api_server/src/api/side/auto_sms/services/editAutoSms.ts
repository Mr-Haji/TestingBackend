import ClientError from "../../../../config/linked/errors/ClientError";
import AutoSMS from "../../../../config/linked/models/AutoSMS";
import { validateEditSms } from "../validation/edit";

export const editAutoSms = async (id: string, data: any) => {
  const autoSms = await AutoSMS.findOne({ _id: id });
  if (!autoSms) throw new ClientError("Auto SMS not found");

  const fields = await validateEditSms(data);

  if (fields.model && fields.model !== autoSms.model) {
    // @ts-ignore
    autoSms.model = fields.model;
  }

  if (fields.status && fields.status !== autoSms.status) {
    // @ts-ignore
    autoSms.status = fields.status;
  }

  if (fields.content && fields.content !== autoSms.content) {
    // @ts-ignore
    autoSms.content = fields.content;
  }

  if (typeof fields.active === "boolean" && fields.active !== autoSms.active) {
    // @ts-ignore
    autoSms.active = fields.active;
  }

  await autoSms.save();
  return;
};
