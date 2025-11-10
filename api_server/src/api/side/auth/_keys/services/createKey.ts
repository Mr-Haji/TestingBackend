import { genString } from "@config/linked/utils";
import { reqUser } from "@defs/request";
import ApiKey from "@models/ApiKey";
import { validateCreateKey } from "../validation/create";

export const createKey = async (data: any, user: reqUser) => {
  // limit to already existing
  const fields = await validateCreateKey(data);

  const apikey = await ApiKey.create({
    user: { _id: user._id },
    label: fields.label || "generated " + Date.now(),
    key: genString("AP", 41),
  });

  await ApiKey.deleteOne({ "user._id": user._id, _id: { $ne: apikey._id } }); // replace old key

  // could use session
  return apikey;
};
