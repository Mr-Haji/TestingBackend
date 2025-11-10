import Fees from "../../../../config/linked/models/Fees";
import { getCached, setCache } from "../../../../config/utils/redis";
import { CACHE_KEY } from "../utils";

export const getActivePacks = async () => {
  const cached_value = await getCached(CACHE_KEY);
  if (cached_value) {
    console.log("=> /active-packs via cache");
    return cached_value;
  }

  const activeFees = await Fees.findOne({ active: true }).lean();
  if (!activeFees) {
    await setCache(CACHE_KEY, []);
    return [];
  }

  await setCache(CACHE_KEY, activeFees.packs);

  return activeFees.packs;
};
