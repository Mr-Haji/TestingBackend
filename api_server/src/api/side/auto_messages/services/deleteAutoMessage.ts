import ClientError from "@config/linked/errors/ClientError";
import AutoMessage from "@models/AutoMessage";

export const deleteAutoMessage = async (id: string) => {
  const { ok, n } = await AutoMessage.deleteOne({ _id: id });
  if (n !== 1) throw new ClientError(`Message ${id} not found`);
  return { _id: id };
};
