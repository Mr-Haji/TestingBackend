import ClientError from "@config/linked/errors/ClientError";
import { reqUser } from "@defs/request";
import User from "@models/User";
import { hashString } from "@modulesB/auth/utils/encryption";
import { ensurePhoneUnique } from "@modulesB/auth/utils/misc";
import { validateEditMember } from "../validation/member";
import { endUserSessions } from "@modulesB/auth/utils/session";

export const editMember = async (id: string, data: any, reqUser: reqUser & { role: "client" }) => {
  const member = await User.findOne(
    { _id: id, role: "client", "client._id": reqUser.client._id },
    "name phone team_options +password role"
  );
  if (member?.role !== "client") throw new ClientError(`team member ${id} not found`, `membre de l'équipe ${id} introuvable`);
  const fields = await validateEditMember(data);

  if (fields.name && member.name !== fields.name) {
    member.name = fields.name;
  }
  if (fields.phone && member.phone !== fields.phone) {
    await ensurePhoneUnique(fields.phone);
    member.phone = fields.phone;
  }

  if (fields.password) {
    member.password = await hashString(fields.password);
    await endUserSessions([member._id]);
  }

  if (fields.team_options) {
    member.team_options = { ...member.team_options, ...fields.team_options };
  }

  await member.save();
  return { ...member.toObject(), password: undefined };
};
