import ClientError from "../../../../config/linked/errors/ClientError";
import AutoSMS from "../../../../config/linked/models/AutoSMS";

export const delAutoSms = async (id: string) => {
  const autoSms = await AutoSMS.findOne({ _id: id }, "_id");
  if (!autoSms) throw new ClientError("Auto SMS not found");

  await autoSms.delete();
  return autoSms;
};
