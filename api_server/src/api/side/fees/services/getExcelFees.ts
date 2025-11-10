import ClientError from "../../../../config/linked/errors/ClientError";
import Fees from "../../../../config/linked/models/Fees";
import { convertToSheet } from "../utils";

export const getExcelFees = async (fees_id: string) => {
  const fees = await Fees.findOne({ _id: fees_id });
  if (!fees) throw new ClientError(`Could not find fees ${fees_id}`);

  const buffer = await convertToSheet(fees);

  return buffer;
};
