import ClientError from "@config/linked/errors/ClientError";
import SupportCategory from "@models/SupportCategory";

export const deleteSupportCategory = async (id: string) => {
  const { ok, n } = await SupportCategory.deleteOne({ _id: id });
  if (n !== 1) throw new ClientError(`Support Category ${id} not found`);
  return { _id: id };
};
