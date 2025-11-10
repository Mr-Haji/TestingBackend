import ClientError from "@config/linked/errors/ClientError";
import Cycle from "@models/Cycle";
import { getHtmlFromCycle } from "../utils";

export const getCycleHtml = async (id: string) => {
  const cycle = await Cycle.findOne({ _id: id });
  if (!cycle) throw new ClientError(`cycle ${id} not found`);

  const html = await getHtmlFromCycle(cycle);
  return html;
};
