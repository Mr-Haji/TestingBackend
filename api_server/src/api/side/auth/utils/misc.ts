import ClientError from "@linked/errors/ClientError";
import { COUNTRY_CODE } from "@config/linked/constants";
import { reqUser } from "@defs/request";
import { IUser } from "@defs/user";
import User from "@models/User";
import { FilterQuery } from "mongoose";
import { IClient } from "@defs/client";

export const ensureEmailUnique = async (email_address: string) => {
  const exists = await User.exists({ email: new RegExp(email_address, "i") });
  if (!exists) return;
  // email already exists;
  throw new ClientError(`email already used`, `email déjà utilisé`);
};

export const ensurePhoneUnique = async (phone_number: string) => {
  const exists = await User.exists({ phone: new RegExp(phone_number) });
  if (!exists) return;
  // phone already exists;
  throw new ClientError(`phone already used`, `numéro de téléphone déjà utilisé`);
};

export const fmtPhone = (num: string) => {
  console.log("+" + COUNTRY_CODE + num);
  return "+" + COUNTRY_CODE + num;
};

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
  };
};

export const validateReferrerID = async (referrer_id: string) => {
  const user = await User.findOne({ role: "client", "client._id": referrer_id, active: true }, "client.referral").lean();
  if (user?.client?.referral?.enabled) return { _id: referrer_id };
  console.log(`unfound referral_id: ${referrer_id}`);
};

export const getTenantAgents = async (tenant_id: string): Promise<Pick<IClient, "assigned_commercial" | "assigned_followup">> => {
  const agents: IUser[] = await User.find(
    {
      $or: [
        { role: "followup", "followup.tenant._id": tenant_id },
        { role: "commercial", "commercial.tenant._id": tenant_id },
      ],
    },
    "_id name phone role"
  ).lean();

  const followup = agents.find(agent => agent.role === "followup");
  const commercial = agents.find(agent => agent.role === "commercial");

  const assigned_followup = !followup ? undefined : { _id: followup._id, name: followup.name, phone: followup.phone };
  const assigned_commercial = !commercial ? undefined : { _id: commercial._id, name: commercial.name, phone: commercial.phone };

  return {
    assigned_followup,
    assigned_commercial,
  };
};
