import { decrypt } from "../utils/encryption";
import { endSession } from "../utils/session";

export const logout = async (session_id: string) => {
  await endSession(decrypt(session_id));
};
