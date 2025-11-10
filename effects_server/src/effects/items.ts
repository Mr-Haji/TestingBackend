import { IItem } from "@defs/item";
import Item from "@models/Item";
import { getCached, setCache } from "@config/utils/redis";
import { IStreamEvent } from "@defs/streams";
import Queue from "queue";
import { pushAMQPQueue } from "../config/utils/rabbitmq";

const resumeTokenKey = "item-resume-token";

export default async function (callbackQueue: Queue) {
  let initialResumeToken: string | undefined = await getCached(resumeTokenKey);
  console.log("resuming items after: ", (initialResumeToken as any)?._data);
  const itemChangeStream = Item.watch(undefined, {
    fullDocument: "updateLookup",
    resumeAfter: initialResumeToken,
  });

  itemChangeStream.on("change", (data: any) => {
    callbackQueue.push(async function () {
      await changeHandler(data);
    });
  });

  async function changeHandler(data: IStreamEvent<IItem>) {
    console.log(`Item ${data.operationType}.`);

    if (!["insert", "update", "remove"].includes(data.operationType)) return;

    console.log("refreshing item-resume-token", (data._id as any)._data);

    await setCache(resumeTokenKey, data._id);

    switch (data.operationType) {
      case "update":
        await handleItemUpdate(data.fullDocument, data.updateDescription);
        break;
      default:
        console.log(`unandled item case: ${data.operationType}`, data.fullDocument);
        break;
    }
  }

  async function handleItemUpdate(
    item?: IItem,
    updateDescription?: (IStreamEvent<IItem> & { operationType: "update" })["updateDescription"]
  ) {
    if (!item || !updateDescription) return;

    const { updatedFields, removedFields } = updateDescription;

    if (updatedFields?.status === "available") {
      // was undergoing transfer now scanned available
      //
      if (item.previous_state!.status === "undergoing transfer") {
        // transfer item is directly handled in the api now, no longer waiting for effects
        // console.log(`item ${item._id} available from transfer`);
        // await pushAMQPQueue({
        //   type: "transfer-item",
        //   args: { item_id: item._id, transfer_id: item.previous_state!.transfer!._id },
        // });
        return;
      }

      // item scanned by warehouse, not through pickup or for transfer
      if (
        !updatedFields?.pickup &&
        item.previous_state!.status !== "undergoing transfer" &&
        item.previous_state!.status !== "undergoing pickup"
      ) {
        console.log(`item ${item._id} available from warehouse scan (non pickup, non transfer)`);
        return await pushAMQPQueue({
          type: "item-available",
          args: { item_id: item._id, product_id: item.product._id, warehouse_id: item.warehouse!._id },
        });
      }
    }

    // item unreserved
    if (removedFields?.some(field => field.startsWith("reserved_")) && isUsable(item)) {
      console.log(`item ${item._id} available from unreserving`);
      return await pushAMQPQueue({
        type: "item-available",
        args: { item_id: item._id, product_id: item.product._id, warehouse_id: item.warehouse!._id },
      });
    }
  }
}

function isUsable(item: IItem): boolean {
  if (item.reserved_order) return false;
  if (item.reserved_transfer) return false;
  if (item.status !== "available") return false;
  return true;
}
