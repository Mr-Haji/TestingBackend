import CryptoJS from "crypto-js";
import bcrypt from "bcryptjs";

/**
 * Return AES Encrypted String
 */
export const encrypt = (text: string) => {
  return CryptoJS.AES.encrypt("" + text, process.env.AES_SECRET + "").toString();
};

/**
 * Return AES Decrypted String
 */
export const decrypt = (text: string) => {
  const bytes = CryptoJS.AES.decrypt("" + text, process.env.AES_SECRET + "");
  return bytes.toString(CryptoJS.enc.Utf8);
};

/**
 * Returns Hashed String
 */
export const hashString = async (string: string) => {
  return await bcrypt.hash(string, 10);
};

/**
 * Compares hashed string to unhashed string
 * @param string Non Hashed String
 * @param hash Hashed String
 */
export const compareHash = async (string: string, hash: string) => {
  return await bcrypt.compare(string, hash);
};
