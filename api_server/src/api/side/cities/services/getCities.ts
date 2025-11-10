import { ICity } from "@defs/city";
import City from "@models/City";
import { FilterQuery, QueryOptions } from "mongoose";
import { citiesToSuperCity, getCachedCities, setCachedCities } from "../utils";

export const getCities = async (filter: FilterQuery<ICity> = {}, options: QueryOptions = {}) => {
  let cachedSuperCities = await getCachedCities();
  if (cachedSuperCities) return cachedSuperCities;
  const cities = await City.find({}, null, {}).lean();
  const newSuperCities = await citiesToSuperCity(cities);
  await setCachedCities(newSuperCities);
  return newSuperCities;
};
