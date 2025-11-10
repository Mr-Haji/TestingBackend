import AutoSMS from "../../../../config/linked/models/AutoSMS";
import { reqUser } from "../../../../config/linked/types/request";
import { getDocumentClient } from "../../../../config/utils/misc";
import { validateCreateSms } from "../validation/create";

export const createAutoSms = async (data: any, user: reqUser) => {
  const fields = await validateCreateSms(data);

  const autoSms = await AutoSMS.create({
    model: fields.model,
    status: fields.status,
    content: fields.content,
    active: fields.active,
    client: user.role === "client" ? await getDocumentClient(user) : undefined,
  });

  return autoSms;
};
