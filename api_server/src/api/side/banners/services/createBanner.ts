import Banner from "@models/Banner";
import { validateCreateBanner } from "../validation/create";

export const createBanner = async (data: any) => {
  const fields = await validateCreateBanner(data);

  const banner = await Banner.create(fields);

  return banner;
};
