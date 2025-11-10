import { ITransfer } from "@defs/transfer";
import Transfer from "@models/Transfer";
import { reqUser } from "@defs/request";
import { getCached, setCache } from "@config/utils/redis";
import Queue from "queue";
import { IStreamEvent } from "@defs/streams";
import { pushAMQPQueue } from "../config/utils/rabbitmq";

const resumeTokenKey = "transfer-resume-token";

export default async function (callbackQueue: Queue) {
  let initialResumeToken: string | undefined = await getCached(resumeTokenKey);

  console.log("resuming transfers after: ", (initialResumeToken as any)?._data);
  const transferChangeStream = Transfer.watch(undefined, {
    fullDocument: "updateLookup",
    resumeAfter: initialResumeToken,
  });

  transferChangeStream.on("change", (data: any) => {
    callbackQueue.push(async function () {
      await changeHandler(data);
    });
  });

  async function changeHandler(data: IStreamEvent<ITransfer>) {
    console.log(`Transfer ${data.operationType}.`);

    if (!["insert", "update", "remove"].includes(data.operationType)) return;

    console.log("refreshing transfer-resume-token", (data._id as any)._data);
    await setCache(resumeTokenKey, data._id);

    switch (data.operationType) {
      case "update":
        await handleTransferUpdate(data.fullDocument, data.updateDescription);
        break;
      default:
        console.log(`unandled case transfer ${data.operationType}`, data.fullDocument);
        break;
    }
  }

  async function handleTransferUpdate(
    transfer?: ITransfer,
    updateDescription?: (IStreamEvent<ITransfer> & { operationType: "update" })["updateDescription"]
  ) {
    if (!transfer || !updateDescription) return;

    console.log("transfer updated ", transfer._id);
    const { updatedFields } = updateDescription;
    if (updatedFields?.status === "fulfilled") {
      return await pushAMQPQueue({
        type: "transfer-fulfilled",
        args: {
          transfer_id: transfer._id,
          container_id: transfer.container!._id,
          items: transfer.items!,
          order_id: transfer.order?._id,
        },
      });
    }
  }
}
