import { htmlToBase64Pdf } from "../utils";
import { validateGetPdf } from "../validation/pdf";

export const getPdf = async (data: any) => {
  const fields = await validateGetPdf(data);
  const pdfbase64 = await htmlToBase64Pdf(fields.html, fields.options);

  return pdfbase64;
};
