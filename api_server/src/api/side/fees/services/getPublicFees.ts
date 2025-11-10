import { publicFee } from "@defs/fees";
import Fees from "@models/Fees";
import { getCities } from "@modulesB/cities/services/getCities";
import { getClientOrderFee } from "../utils";

export const getPublicFees = async () => {
  const pack = "express_pack";
  const currentFees = await Fees.findOne({ packs: pack, active: true }).lean();
  const superCities = await getCities();

  const public_fees: publicFee = { request_date: new Date().toString(), order_fees: [] };

  for (const { canOrder, name } of superCities) {
    if (!canOrder) continue;
    const fee = currentFees ? await getClientOrderFee(name, name, pack, currentFees) : { fee: 1 };
    public_fees.order_fees.push({ city: name, fee: fee.fee });
  }

  return public_fees;
};
