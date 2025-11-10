import City from "@models/City";
import { ClientSession } from "mongoose";
import { handleRemovedCities } from "../utils";
import { validateSetCities } from "../validation/set";

export const setCities = async (data: any, session: ClientSession) => {
  const fields = await validateSetCities(data);

  const currentCities = await City.find({}, "name").lean();
  const removedCities = currentCities.filter(city => !fields.cities.some(cit => cit.name === city.name));
  // allow removal of city in options without verifying active orders and stuff. as well as warehouse fees etc.
  // await handleRemovedCities(
  //   removedCities.map(city => city.name),
  //   session
  // );

  await City.deleteMany({}, { session });
  return await City.create(fields.cities, { session });
};
