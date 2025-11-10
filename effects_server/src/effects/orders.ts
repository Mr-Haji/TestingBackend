import { IOrder } from "@defs/order";
import Order from "@models/Order";
import { getCached, setCache } from "@config/utils/redis";
import Queue from "queue";
import { IStreamEvent } from "@defs/streams";
import { pushAMQPQueue } from "../config/utils/rabbitmq";

const resumeTokenKey = "order-resume-token";

export default async function (callbackQueue: Queue) {
  let initialResumeToken: string | undefined = await getCached(resumeTokenKey);
  //@ts-ignore
  console.log("resuming orders after: ", initialResumeToken?._data);
  const orderChangeStream = Order.watch(undefined, {
    fullDocument: "updateLookup",
    resumeAfter: initialResumeToken,
  });

  orderChangeStream.on("change", (data: any) => {
    callbackQueue.push(async function () {
      await changeHandler(data);
    });
  });

  async function changeHandler(data: IStreamEvent<IOrder>) {
    console.log(`Order ${data.operationType}.`);

    if (!["insert", "update", "remove"].includes(data.operationType)) return;

    console.log("refreshing order-resume-token", (data._id as any)._data);
    await setCache(resumeTokenKey, data._id);

    switch (data.operationType) {
      case "update":
        await handleOrderUpdate(data.fullDocument, data.updateDescription);
        break;
      default:
        console.log(`unandled case order ${data.operationType}`, data.fullDocument);
        break;
    }
  }

  async function handleOrderUpdate(
    order?: IOrder,
    updateDescription?: (IStreamEvent<IOrder> & { operationType: "update" })["updateDescription"]
  ) {
    if (!order || !updateDescription) return;
    const { updatedFields } = updateDescription;
    if (updatedFields?.status) {
      let broadcastStatus: string = updatedFields?.status;

      if (updatedFields.status === "cancelled" && updatedFields.refused === true) {
        broadcastStatus = "refused";
      }

      return await pushAMQPQueue({
        type: "order-status",
        args: {
          order_id: order._id,
          status: broadcastStatus,
        },
      });
    }
  }
}
