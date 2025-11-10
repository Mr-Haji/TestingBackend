import { ClientSession } from "mongoose";
import { ensureEmailUnique, ensurePhoneUnique, getTenantAgents, validateReferrerID } from "../utils/misc";
import { validateRegister } from "../validation/register";
import { ensureCityExists } from "@modulesB/cities/utils";
import Client from "@models/Client";
import User from "@models/User";
import { hashString } from "../utils/encryption";
import { setCache } from "@config/utils/redis";
import { getVerifyCode } from "./verify";
import { IUser } from "../../../../config/linked/types/user";
import { reqTenant } from "@defs/request";

export const registerClient = async (data: any, skipVerification = false, reqTenant?: reqTenant) => {
  const fields = await validateRegister(data);

  // await ensureEmailUnique(fields.email);
  await ensurePhoneUnique(fields.phone);
  await ensureCityExists(fields.client.location.city);

  const client = new Client({
    brand: { name: " " },
    ...fields.client,
  });

  if (reqTenant) {
    client.tenant = { _id: reqTenant._id, domain: reqTenant.domain };
    const { assigned_followup, assigned_commercial } = await getTenantAgents(reqTenant._id);
    if (assigned_followup) client.assigned_followup = assigned_followup;
    if (assigned_commercial) client.assigned_commercial = assigned_commercial;
    if (reqTenant.pack) client.pack = reqTenant.pack;
  }

  if (fields.referrer_id) {
    client.referrer_client = await validateReferrerID(fields.referrer_id);
  }

  const fetus: Pick<IUser & { role: "client" }, "name" | "password" | "isMainUser" | "role" | "client"> = {
    name: fields.name,
    // email: fields.email,
    // phone: fields.phone,
    password: await hashString(fields.password),
    role: "client",
    isMainUser: true,
    client,
  };

  const user = new User(fetus);
  if (!skipVerification) {
    await setCache(`unverified:${fields.phone}`, user.toObject()); // set cache exp instead
    getVerifyCode({ phone: fields.phone }).catch(console.error);
  } else {
    user.phone = fields.phone;
    return user;
  }

  return { ...user.toObject(), password: undefined };
};
