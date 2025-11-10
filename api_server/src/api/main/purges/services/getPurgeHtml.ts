import ClientError from "@config/linked/errors/ClientError";
import { getHtmlFromPurge } from "../utils";
import Purge from "@models/Purge";

export const getPurgeHtml = async (ids: string[]) => {
  const purges = await Purge.find({ _id: { $in: ids } });

  if (purges.length === 0) throw new ClientError("purges not found");

  const html = await getHtmlFromPurge(purges);

  //Update the purges to be marked as is_printed

  await Purge.updateMany({ _id: { $in: ids } }, { is_printed: true });

  return html;
};
