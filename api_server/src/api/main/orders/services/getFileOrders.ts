import ClientError from "@linked/errors/ClientError";
import { parseFileOrders } from "../utils/file";

export const getFileOrders = async (file: any) => {
  if (!file) {
    throw new ClientError("File missing", "Fichier introuvable");
  }
  try {
    const orders = parseFileOrders(file);
    return orders;
  } catch (err) {
    console.log(err);
    throw new ClientError("File could not be parsed.", "Fichier n'a pas pu être analysé");
  }
};
