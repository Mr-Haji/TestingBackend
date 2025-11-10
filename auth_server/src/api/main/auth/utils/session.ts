import { ACCESS_COOKIE, COOKIE_LIFE } from "@config/linked/constants";
import { ISession } from "@defs/session";
import { clearCached, getCached, setCacheExp, getCacheKeys, checkKeyExists } from "@config/utils/redis";
import { generateID } from "@config/utils/misc";

/**
 * Gets Session and ads time
 * @param id - Session ID
 * @param extendMs - How many milliseconds to add to life
 * @returns
 */
export const getSession = async (id: string, extendMs: number) => {
  const session: ISession = await getCached(`session:${id}`);
  if (session && extendMs) {
    const newExpiry = new Date(session.timestamps.expires_at).getTime() + extendMs;
    setCacheExp(`session:${id}`, newExpiry, {
      ...session,
      timestamps: { ...session.timestamps, expires_at: new Date(newExpiry) },
    });
  }
  return session;
};

/**
 * updates session data and sets time
 * @param id - Session ID
 * @param expMs - How many milliseconds to add to life'
 * @param data - new data
 * @returns
 */
export const updateSession = async (id: string, expMs: number, data: any) => {
  return await setCacheExp(`session:${id}`, expMs, data);
};

/**
 * Clears Session from Cache
 * @param id - Session ID
 */
export const endSession = async (id: string) => {
  await clearCached(`session:${id}`);
};

export const createSession = async (data: Pick<ISession, "info" | "user">, retriesLeft = 3): Promise<ISession["_id"]> => {
  if (retriesLeft < 0) throw new Error("Failed to generate unique session ID");

  const uniqueId = `${data.user._id}-${generateID()}`;
  const collision = await checkKeyExists(`session:${uniqueId}`);
  if (collision) return createSession(data, retriesLeft - 1);

  const session: ISession = {
    _id: uniqueId,
    user: data.user,
    info: data.info,
    timestamps: { created: new Date(), accessed: new Date(), expires_at: new Date(Date.now() + COOKIE_LIFE) },
  };

  await setCacheExp(`session:${uniqueId}`, COOKIE_LIFE, session);

  return session._id;
};

export const endUserSessions = async (user_ids: string[]) => {
  for (const id of user_ids) {
    const session_keys = await getCacheKeys(`session:${id}-*`);
    for (const key of session_keys) {
      await clearCached(key);
    }
  }
};

export const userSessionExists = async (user_id: string) => {
  return await checkKeyExists(`session:${user_id}-*`);
};

export const updateSessionUser = async (userData: ISession["user"]) => {
  const session_keys = await getCacheKeys(`session:${userData._id}-*`);
  for (const key of session_keys) {
    const session: ISession = await getCached(key);
    if (!session) continue;
    const msLeft = new Date(session.timestamps.expires_at).getTime() - Date.now();
    await setCacheExp(key, msLeft, { ...session, user: userData });
  }
};

export const clearAllSessions = async () => {
  const session_keys = await getCacheKeys(`session:*`);
  for (const key of session_keys) {
    await clearCached(key);
  }
};
