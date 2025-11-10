import ClientError from "@config/linked/errors/ClientError";
import Banner from "@models/Banner";

export const deleteBanner = async (id: string) => {
  const { ok, n } = await Banner.deleteOne({ _id: id });
  if (n !== 1) throw new ClientError(`banner ${id} not found`);
  return { _id: id };
};
