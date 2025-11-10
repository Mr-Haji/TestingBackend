import ClientError from "@config/linked/errors/ClientError";
import Cycle from "@models/Cycle";
import { getHtmlFromCycle } from "../utils";
import { convertHtmlToPdf } from "@modulesB/print/utils";

export const getCyclePdf = async (id: string) => {
  const cycle = await Cycle.findOne({ _id: id });
  if (!cycle) throw new ClientError(`cycle ${id} not found`);

  const html = await getHtmlFromCycle(cycle);
  const pdfbase64 = await convertHtmlToPdf(html);

  const buffer = Buffer.from(pdfbase64, "base64");

  return buffer;
};
