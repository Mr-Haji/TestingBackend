import { endUserSessions } from "../utils/session";
import { validateEndSessions } from "../validation/end";

export const endSessions = async (data: any) => {
  const fields = await validateEndSessions(data);
  await endUserSessions(fields.user_ids);
  return fields.user_ids;
};
