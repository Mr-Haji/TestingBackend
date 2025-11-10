import ClientError from "@linked/errors/ClientError";
import City from "@models/City";
import { ensureCityDeletable } from "../utils";

export const delCity = async (id: string) => {
  // const city = await City.findOne({ _id: id });
  // if (!city) {
  //   throw new ClientError("CI01", "Ville introuvable");
  // }

  // await ensureCityDeletable(city.name);
  throw new Error("depracated route");
  // return await city.remove();
};
