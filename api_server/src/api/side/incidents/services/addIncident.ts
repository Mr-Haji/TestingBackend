import { reqUser } from "@defs/request";
import Incident from "@models/Incident";
import { validateAddIncident } from "../validation/add";

export const addIncident = async (data: any, user?: reqUser, user_agent?: string) => {
  const fields = await validateAddIncident(data);

  return await Incident.create({
    ...fields,
    user_agent,
    user: user ? { _id: user._id, email: user.email, role: user.role } : undefined,
  });
};
