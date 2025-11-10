import ClientError from "@linked/errors/ClientError";
import Container from "@models/Container";
import { getContainerItemMetadata } from "../utils";

export const getItemData = async (id: string) => {
  const container = await Container.findOne({ _id: id }).lean();
  if (!container) throw new ClientError(`Container ${id} not found`, `Conteneur ${id} introuvable`);
  if (!container.transfers?.length) return {};
  return await getContainerItemMetadata(container);
};
