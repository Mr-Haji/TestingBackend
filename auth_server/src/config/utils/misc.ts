import { reqUser } from "@defs/request";
import { customAlphabet } from "nanoid";
import jwt from "jsonwebtoken";
import { checkKeyExists, clearCached } from "@config/utils/redis";
import User from "@models/User";
import assert from "assert";
import { COOKIE_LIFE } from "../linked/constants";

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
 * Check if user token is invalid
 */
export const isInvalid = async (token: string) => {
  return await checkKeyExists(`invalid:${token}`);
};

/**
 * Checks if the user needs a renewed token
 */
export const isOutdated = async (user_id: string): Promise<boolean> => {
  return await checkKeyExists(`renew:${user_id}`);
};

/**
 * removed user renew needeed
 */
export const unmarkOutdated = async (user_id: string): Promise<any> => {
  return await clearCached(`renew:${user_id}`);
};

export const getFreshUserData = async (user_id: string): Promise<reqUser> => {
  const user = await User.findOne(
    { _id: user_id },
    "-timestamps -deleted -active -government_id -government_image -image -password"
  ).lean();

  assert(!!user);

  // @ts-ignore
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    image: user.image,
    role: user.role,
    identity_verified: user.identity_verified,
    isMainUser: !!user.isMainUser,
    team_options: user.team_options,
    // @ts-ignore
    [user.role]: user[user.role],
    access_restrictions: user.access_restrictions,
    additionalPhone: user.additionalPhone,
  };
};

export function getStringCookie(cname: string, cookies: string = "") {
  let name = cname + "=";
  let decodedCookie = decodeURIComponent(cookies);
  let ca = decodedCookie.split(";");
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) == " ") {
      c = c.substring(1);
    }
    if (c.indexOf(name) == 0) {
      return c.substring(name.length, c.length);
    }
  }
  return "";
}

export const getFmtTimeline = (status: string) => {
  return status + " - " + getFmtDate();
};

const getFmtDate = () => {
  return new Date().toLocaleString("en-US", { timeZone: "America/New_York" }).replace(",", ""); // 8/19/2020 9:29:51 AM
};

/**
 *
 * @param {string} [prefix] - letters to prepend to generated string
 * @param {number} [length] - length of string
 * @returns
 */
export const genString = (prefix = "", length = 3) => {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "012345689";
  const lett = customAlphabet(letters, length);
  const num = customAlphabet(numbers, length);
  // if (prefix) prefix += "_";
  // return prefix + lett() + "_" + num();
  return prefix + lett() + num();
};

export const generateID = (length = 10) => {
  const letters = "abcdefghijkmopqrstuvwxyz0123456789";
  const func = customAlphabet(letters, length);

  return func();
};

export const getCookieOpts = (): any => {
  return {
    httpOnly: true,
    maxAge: COOKIE_LIFE,
    secure: ["production", "staging"].includes(process.env.APP_ENV!),
    domain: ["production", "staging"].includes(process.env.APP_ENV!) ? ".livo.ma" : undefined,
    sameSite: ["production", "staging"].includes(process.env.APP_ENV!) ? "None" : "Lax",
  };
};
