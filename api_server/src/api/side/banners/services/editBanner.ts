import ClientError from "@config/linked/errors/ClientError";
import Banner from "@models/Banner";
import { validateEditBanner } from "../validation/edit";

export const editBanner = async (id: string, data: any) => {
  const banner = await Banner.findOne({ _id: id });
  if (!banner) throw new ClientError(`banner ${id} not found`);

  const fields = await validateEditBanner(data);

  if (typeof fields.active === "boolean") {
    banner.active = fields.active;
  }

  if (fields.text) {
    banner.text = fields.text;
  }

  if (typeof fields.target === "object") {
    banner.target = { ...banner.target, ...fields.target };
  }

  await banner.save();

  return banner;
};
