import { generateSpreadsheet } from "../utils";
import { getPublicFees } from "./getPublicFees";

export const getExcelPublicFees = async () => {
  const public_fees = await getPublicFees();
  return generateSpreadsheet(public_fees);
};
