import { reqUser } from "@defs/request";
import User from "@models/User";
import { ensurePhoneUnique, verifyClient } from "@modulesA/users/utils";
import { validateMemberLimitReached } from "../utils";
import { validateAddMember } from "../validation/member";
import { hashString } from "@modulesB/auth/utils/encryption";
import { IUser } from "@defs/user";

export const addMember = async (reqUser: reqUser & { role: "client" }, data: any) => {
  await validateMemberLimitReached(reqUser.client._id);

  const fields = await validateAddMember(data);
  await ensurePhoneUnique(fields.phone);

  const member = await User.create({
    name: fields.name,
    phone: fields.phone,
    role: "client",
    team_options: fields.team_options,
    password: await hashString(fields.password),
    identity_verified: true,
    client: await verifyClient(reqUser.client._id),
  });

  return { ...member.toObject(), password: undefined };
};
