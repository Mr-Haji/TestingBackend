import { reqUser } from "../../../../config/linked/types/request";
import { convertHtmlToPdf, getOrdersHtml, getOrdersHtml2, updateOrdersPrinters } from "../utils";
import { validateOrderStickers } from "../validation/orders";

export const getOrders = async (data: any, user: reqUser) => {
  const fields = await validateOrderStickers(data);

  // testing
  // const html = await getOrdersHtml2(
  //   [
  //     ...fields.slots,
  //     ...fields.slots,
  //     ...fields.slots,
  //     ...fields.slots,
  //     ...fields.slots,
  //     ...fields.slots,
  //     ...fields.slots,
  //     ...fields.slots,
  //     ...fields.slots,
  //     ...fields.slots,
  //   ],
  //   user,
  //   fields.gridType,
  //   fields.variant
  // );

  // add user check
  const html = await getOrdersHtml2(fields.slots, user, fields.gridType, fields.variant);

  const type = fields.gridType === "4x4" || fields.gridType === "single" ? "pdf" : "html";

  const order_ids = fields.slots.filter(slot => !!slot).map(slot => slot!.order_id) as string[];
  updateOrdersPrinters(order_ids, user._id).catch(err => console.log(`Failed to update order printers`, err));

  if (type === "html") return { type, data: html };

  return { type, data: await convertHtmlToPdf(html, fields.gridType) };
};
