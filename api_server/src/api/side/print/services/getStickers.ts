import { getStickerHtml } from "../utils";
import { validateCreateStickers } from "../validation/stickers";

export const getStickers = async (data: any) => {
  const fields = await validateCreateStickers(data);

  return { type: "html", data: await getStickerHtml(fields.slots) };
};
