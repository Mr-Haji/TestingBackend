import { IFees } from "../../../../config/linked/types/fees";
import { accPacks, getSheetConditions } from "../utils";
import { GoogleSpreadsheet } from "google-spreadsheet";
import assert from "assert";
import { validateFees } from "../validation/create";

export const getJsonSheet = async (sheet_id: string) => {
  assert(!!sheet_id);
  assert(!!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL);
  assert(!!process.env.GOOGLE_PRIVATE_KEY);

  const doc: any = new GoogleSpreadsheet(sheet_id);

  await doc.useServiceAccountAuth({
    client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    private_key: process.env.GOOGLE_PRIVATE_KEY,
  });

  await doc.loadInfo();

  for (const sheet of doc.sheetsByIndex) {
    await sheet.loadHeaderRow();
    sheet.headers = sheet.headerValues;
    sheet.rows = (await sheet.getRows()).map((row: any) => row._rawData);
  }

  const warehousingSheet = doc.sheetsByTitle["warehousing"];
  const orderSheet = doc.sheetsByTitle["order"];
  const pickupSheet = doc.sheetsByTitle["pickup"];
  const transferSheet = doc.sheetsByTitle["transfer"];
  const refusalSheet = doc.sheetsByTitle["refusal"];

  const fees: any = {
    name: `sheet_${sheet_id}`,
    packs: [],
    warehousing: {
      _default: 0,
      conditions: getSheetConditions(warehousingSheet.headers, warehousingSheet.rows),
    },
    order: {
      _default: 0,
      conditions: getSheetConditions(orderSheet.headers, orderSheet.rows),
    },
    pickup: {
      _default: 0,
      conditions: getSheetConditions(pickupSheet.headers, pickupSheet.rows),
    },
    transfer: {
      _default: 0,
      conditions: getSheetConditions(transferSheet.headers, transferSheet.rows),
    },
    refusal: {
      _default: 0,
      conditions: getSheetConditions(refusalSheet.headers, refusalSheet.rows),
    },
  };

  fees.packs = accPacks(
    Object.values(fees)
      .filter((obj: any) => !!obj.conditions)
      .map((obj: any) => obj.conditions)
      .flat()
  );

  return await validateFees(fees);
};
