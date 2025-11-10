import { genString } from "@config/linked/utils";
import ApiKey from "@models/ApiKey";

export const getOrCreateAPIToken = async (user_id: string) => {
  const token = await ApiKey.findOne({ "user._id": user_id }).lean();
  if (token) return token.key;

  const new_token = await ApiKey.create({
    user: { _id: user_id },
    label: "generated " + Date.now(),
    key: genString("AP", 41),
  });

  return new_token.key;
};
