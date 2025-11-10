import { FilterQuery } from "mongoose";
import User from "../../../../config/linked/models/User";
import { IUser } from "@defs/user";
import { reqUser } from "@defs/request";

export const getReqUser = async (filter: FilterQuery<IUser>): Promise<reqUser> => {
  const user = await User.findOne(filter).lean();
  if (!user) throw new Error("Could not find user");

  // @ts-ignore
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    image: user.image,
    identity_verified: user.identity_verified,
    role: user.role,
    client: user.client,
    deliverer: user.deliverer,
    warehouse: user.role === "warehouse" ? { ...user.warehouse, fees: undefined } : undefined,
    admin: user.admin,
    followup: user.followup,
    payman: user.payman,
    commercial: user.commercial,
    tenant: user.tenant,
    isMainUser: !!user.isMainUser,
    bot: user.bot,
    team_options: user.team_options,
    additionalPhone: user.additionalPhone,
  };
};

export function isJWT(str?: string) {
  return str?.includes(".");
}
