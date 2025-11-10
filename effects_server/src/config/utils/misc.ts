import { customAlphabet } from "nanoid";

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
