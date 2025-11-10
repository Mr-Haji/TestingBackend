import { reqUser } from "@defs/request";
import { IUser } from "@defs/user";
import User from "@models/User";
import { FilterQuery } from "mongoose";

export const getWarehouseOptions = async (current_user: reqUser) => {
  
  const filter : FilterQuery<IUser> = {
    isMainUser: true,
    active: true,
    deleted: { $ne: true },
    role: "warehouse",
  } 

  if (current_user.role === "followup" && current_user.followup.options.warehouses && current_user.followup.options.warehouses.length > 0) {
    filter["_id"] = { $in: current_user.followup.options.warehouses };
  }

  const users = await User.find(filter).lean();

  const options: { _id: string; name: string }[] = [];

  for (const user of users) {
    options.push({ _id: user.warehouse!._id, name: user.warehouse!.name });
  }

  return options;
};
