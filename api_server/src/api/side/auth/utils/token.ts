import jwt from "jsonwebtoken";
import { COOKIE_LIFE } from "@config/linked/constants";
import { setCacheExp, checkKeyExists, clearCached } from "@config/utils/redis";
import { reqUser } from "@defs/request";
import User from "@models/User";

/**
 * Verifies JWT - Either returns data from token or error message
 */
export const verifyToken = (token: string, secret?: string): { data?: any; error?: string } => {
  secret ||= process.env.TOKEN_SECRET;
  if (!secret) {
    throw new Error("TOKEN_SECRET environment variable not found.");
  }
  try {
    const verified = jwt.verify(token, secret);
    return { data: verified };
  } catch (err) {
    return { error: (err as any).message };
  }
};

/**
 * Signs a JWT
 */
export const createToken = (payload: object, options: object, secret?: string) => {
  secret ||= process.env.TOKEN_SECRET;
  if (!secret) {
    throw new Error("TOKEN_SECRET environment variable not found.");
  }
  return jwt.sign(payload, secret, options);
};

/**
 * Parses JWT without caring for expiration
 */
export const parseToken = (token: string, secret?: string) => {
  secret ||= process.env.TOKEN_SECRET;
  if (!secret) {
    throw new Error("TOKEN_SECRET environment variable not found.");
  }
  return jwt.verify(token, secret, {
    ignoreExpiration: true,
  });
};

/**
 * Invalidates token by adding to blacklist
 */
/// replace with http to auth server
export const markInvalid = async (token: string) => {
  await setCacheExp(`invalid:${token}`, 1212, {});
};

/**
 * Check if user token is invalid
 */
/// replace with http to auth server
export const isInvalid = async (token: string) => {
  return await checkKeyExists(`invalid:${token}`);
};

/**
 * Marks User ID as needing a new token
 */
/// replace with http to auth server
export const markOutdated = async (user_id: string) => {
  await setCacheExp(`renew:${user_id}`, COOKIE_LIFE * 3, {});
};

/**
 * Unmark User ID as needing a new token (warning: flaw, if two logins with same user, first to refresh will update, not other)
 * One option is to renew on all session access token renews.
 */
export const unmarkOutdated = async (user_id: string) => {
  await clearCached(`renew:${user_id}`);
};

/**
 * Checks if the user needs a renewed token
 */
export const isOutdated = async (user_id: string): Promise<boolean> => {
  return await checkKeyExists(`renew:${user_id}`);
};

export const getFreshUserData = async (user_id: string): Promise<reqUser | null> => {
  return await User.findOne(
    { _id: user_id, active: true },
    "-timestamps -deleted -active -government_id -government_image -image -password"
  ).lean();
};

export const hasBeenUpdated = async (user_id: string): Promise<void> => {
  await clearCached(`renew:${user_id}`);
};
