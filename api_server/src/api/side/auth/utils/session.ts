import { internalFetch } from "../../../../config/linked/utils";

export const endUserSessions = async (user_ids: string[]) => {
  const res = await internalFetch(`http://${process.env.AUTH_SERVICE!}/auth/end-sessions`, {
    method: "POST",
    body: { user_ids },
  });
};
