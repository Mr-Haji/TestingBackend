import { reqUser } from "@defs/request";
import User from "@models/User";
import { ensurePhoneUnique, verifyClient } from "@modulesA/users/utils";
import { validateAgentLimitReached } from "../utils";
import { validateAddAgent } from "../validation/agent";
import { hashString } from "@modulesB/auth/utils/encryption";
import { IUser } from "@defs/user";

export const addAgent = async (reqUser: reqUser & { role: "tenant" }, data: any) => {
  const fields = await validateAddAgent(data);

  await validateAgentLimitReached(reqUser.tenant._id, fields.role);

  await ensurePhoneUnique(fields.phone);

  const agent = new User({
    name: fields.name,
    phone: fields.phone,
    role: fields.role,
    password: await hashString(fields.password),
  });

  if (agent.role === "followup") {
    agent.followup = { tenant: { _id: reqUser.tenant._id }, options: { cities: [] } };
  }

  if (agent.role === "commercial") {
    agent.commercial = { tenant: { _id: reqUser.tenant._id }, options: {} };
  }

  await agent.save();

  return { ...agent.toObject(), password: undefined };
};
