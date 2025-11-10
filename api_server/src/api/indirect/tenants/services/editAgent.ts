import ClientError from "@config/linked/errors/ClientError";
import { reqUser } from "@defs/request";
import User from "@models/User";
import { hashString } from "@modulesB/auth/utils/encryption";
import { ensurePhoneUnique } from "@modulesB/auth/utils/misc";
import { validateEditAgent } from "../validation/agent";
import { endUserSessions } from "@modulesB/auth/utils/session";

export const editAgent = async (id: string, data: any, reqUser: reqUser & { role: "tenant" }) => {
  const agent = await User.findOne(
    {
      _id: id,
      $or: [
        { role: "followup", "followup.tenant._id": reqUser.tenant._id },
        { role: "commercial", "commercial.tenant._id": reqUser.tenant._id },
      ],
    },
    "name phone +password role"
  );

  if (!agent) throw new ClientError(`team agent ${id} not found`, `agent ${id} de l'équipe  introuvable`);
  const fields = await validateEditAgent(data);

  if (fields.name && agent.name !== fields.name) {
    agent.name = fields.name;
  }
  if (fields.phone && agent.phone !== fields.phone) {
    await ensurePhoneUnique(fields.phone);
    agent.phone = fields.phone;
  }

  if (fields.password) {
    agent.password = await hashString(fields.password);
    await endUserSessions([agent._id]);
  }

  await agent.save();
  return { ...agent.toObject(), password: undefined };
};
