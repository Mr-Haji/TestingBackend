import { reqUser } from "@defs/request";
import User from "@models/User";

export const getState = async (user: reqUser) => {
  if (user.role === "client" && !user.identity_verified) {
    const additional_info = await User.findOne({ _id: user._id }, "government_image government_id").lean();
    if (!additional_info) throw new Error(`could not find user. [crit]`);
    // @ts-ignore
    user.government_id = additional_info.government_id;
    // @ts-ignore
    user.government_image = additional_info.government_image;
  }
  return user;
};
