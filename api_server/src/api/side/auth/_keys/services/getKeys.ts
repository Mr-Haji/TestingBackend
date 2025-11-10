import { reqUser } from "@defs/request";
import ApiKey from "@models/ApiKey";

export const getKeys = async (user: reqUser) => {
  return await ApiKey.find({ "user._id": user._id }).lean();
};
