import { reqUser } from "@defs/request";
import { customAlphabet } from "nanoid";

export const ensureUser = (user?: reqUser) => {
  if (user) return user;
  throw new Error(`Route misconfigure; missing .user`);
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
