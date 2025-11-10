import { addPaymentToCycle, getCurrentCycle } from "../../api/main/cycles/utils";
import { getAutoDeliverer } from "../../api/main/orders/utils";
import { processSMSWithVariables } from "../../api/side/auto_sms/utils";
import { DEFAULT_SMS_RATE } from "../linked/constants";
import AutoSMS from "../linked/models/AutoSMS";
import Order from "../linked/models/Order";
import Payment from "../linked/models/Payment";
import User from "../linked/models/User";
import { orderStatusArgs } from "../linked/types/effects";
import { sendSendSms } from "../utils/twilio";

export const handleOrderStatusChange = async (args: orderStatusArgs) => {
  console.log(`order ${args.order_id} status changed to ${args.status}`);
  return; // skip sms due to cost
  // const order = await Order.findOne(
  //   { _id: args.order_id },
  //   "client._id products status deliverer.phone target cost warehouse._id"
  // ).lean();

  // if (!order) return;

  // const user = await User.findOne({ role: "client", "client._id": order.client._id, isMainUser: true }, "client").lean();

  // if (!user?.client?.sms?.enabled) return;

  // // sms is enabled for the client;

  // // find sms templates for this status, either custom made or default
  // const smsOpts = await AutoSMS.find({
  //   model: "orders",
  //   status: args.status,
  //   $or: [{ client: { $exists: false } }, { "client._id": order.client._id }],
  //   active: true,
  // }).lean();

  // if (!smsOpts.length) return;

  // const systemSms = smsOpts.find(sms => !sms.client);

  // if (!systemSms?.active) return; // system sms is disabled for this status;

  // const customSms = smsOpts.find(sms => sms.client?._id === order.client._id);

  // if (!customSms?.active) return; // custom sms is disabled for this status;

  // await sendSendSms({
  //   to: order.target.phone,
  //   body: processSMSWithVariables(customSms.content, {
  //     order: order._id,
  //     product: order.products[0].product.name,
  //     address: order.target.address,
  //     customer: order.target.name,
  //     cost: order.cost,
  //     deliverer: await pickDelivererIfNeeded({
  //       content: customSms.content,
  //       warehouse_id: order.warehouse!._id,
  //       city: order.target.city,
  //       deliverer_phone: order.deliverer?.phone,
  //     }),
  //   }),
  // });

  // const rate = user.client.sms.rate || DEFAULT_SMS_RATE;

  // const payment = new Payment({
  //   type: "sms",
  //   amount: -rate,
  //   status: "fulfilled",
  //   description: "SMS notitication sent",
  //   bonusable: true,
  //   details: {
  //     client_id: order.client._id,
  //     rate: rate,
  //     order_id: order._id,
  //   },
  // });

  // const clientCycle = await getCurrentCycle("admin-to-client", [order.client._id]);

  // addPaymentToCycle(clientCycle, payment);

  // await clientCycle.save();
};

async function pickDelivererIfNeeded(args: { content: string; warehouse_id: string; city: string; deliverer_phone?: string }) {
  if (!args.content.includes("$deliverer")) return;

  if (args.deliverer_phone) return args.deliverer_phone;

  try {
    const deliverer = await getAutoDeliverer(args.warehouse_id, args.city);
    return deliverer.phone;
  } catch (error) {
    console.log(error, `Failed to get auto deliverer`);
    const wh = await User.findOne({ "warehouse._id": args.warehouse_id }, "phone").lean();
    return wh?.phone || "0670912151";
  }
}
