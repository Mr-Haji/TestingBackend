import { IPickup } from "@defs/pickup";
import Pickup from "@models/Pickup";
import { reqUser } from "@defs/request";
import { getCached, setCache } from "@config/utils/redis";
import Queue from "queue";
import { IStreamEvent } from "@defs/streams";
import { pushAMQPQueue } from "../config/utils/rabbitmq";

const resumeTokenKey = "pickup-resume-token";

export default async function (callbackQueue: Queue) {
  let initialResumeToken: string | undefined = await getCached(resumeTokenKey);
  //@ts-ignore
  console.log("resuming pickups after: ", initialResumeToken?._data);
  const pickupChangeStream = Pickup.watch(undefined, {
    fullDocument: "updateLookup",
    resumeAfter: initialResumeToken,
  });

  pickupChangeStream.on("change", (data: any) => {
    callbackQueue.push(async function () {
      await changeHandler(data);
    });
  });

  async function changeHandler(data: IStreamEvent<IPickup>) {
    console.log(`Pickup ${data.operationType}.`);

    if (!["insert", "update", "remove"].includes(data.operationType)) return;
    // @ts-ignore
    console.log("refreshing pickup-resume-token", data._id._data);
    await setCache(resumeTokenKey, data._id);

    switch (data.operationType) {
      case "insert":
        await handlePickupInsert(data.fullDocument);
        break;
      case "update":
        await handlePickupUpdate(data.fullDocument, data.updateDescription);
        break;
      default:
        console.log(`unandled case pickup ${data.operationType}`, data.fullDocument);
        break;
    }
  }

  async function handlePickupInsert(pickup?: IPickup) {
    if (!pickup) return;
    console.log("new pickup created ", pickup._id);
    if (pickup.type === "free") {
      await pushAMQPQueue({
        type: "pickup-fulfilled",
        args: { pickup_id: pickup._id, warehouse_id: pickup.warehouse._id, products: pickup.products },
      });
    }
  }

  async function handlePickupUpdate(
    pickup?: IPickup,
    updateDescription?: (IStreamEvent<IPickup> & { operationType: "update" })["updateDescription"]
  ) {
    if (!pickup || !updateDescription) return;
    const { updatedFields } = updateDescription;
    if (updatedFields?.status === "fulfilled") {
      console.log(`free pickup created ${pickup._id}, checking orders.`);
      await pushAMQPQueue({
        type: "pickup-fulfilled",
        args: { pickup_id: pickup._id, warehouse_id: pickup.warehouse!._id, products: pickup.products! },
      });
    }
  }
}
