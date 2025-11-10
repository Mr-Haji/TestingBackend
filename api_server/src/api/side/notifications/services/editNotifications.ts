import { reqUser } from "@defs/request";
import { seeNotifications, unseeNotifications } from "../utils";
import { validateEditNotification } from "../validation/edit";

export const editNotifications = async (data: any, user: reqUser) => {
  const fields = await validateEditNotification(data);

  if (fields.seen === true) {
    return await seeNotifications(user._id, fields.ids);
  }

  if (fields.seen === false) {
    return await unseeNotifications(user._id, fields.ids);
  }

  return fields;
};
