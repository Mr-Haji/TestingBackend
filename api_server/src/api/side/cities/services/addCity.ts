import { validateAddCity } from "../validation/add";
import City from "@models/City";
import { ensureNameUnique } from "../utils";

export const addCity = async (data: any) => {
  const fields = await validateAddCity(data);
  if (fields.name) {
    await ensureNameUnique(fields.name);
    return await City.create({ name: fields.name });
  }

  let new_cities = [];
  for (let name of fields.names!) {
    await ensureNameUnique(name);
    new_cities.push(new City({ name }));
  }

  await City.insertMany(new_cities);

  return new_cities;
};
