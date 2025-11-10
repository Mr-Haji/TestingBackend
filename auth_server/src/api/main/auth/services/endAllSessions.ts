import { clearAllSessions } from "../utils/session";

export const endAllSessions = async () => {
  await clearAllSessions();
  return;
};
