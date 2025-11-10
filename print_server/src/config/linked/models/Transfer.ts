import { model, Document } from "mongoose";
import { transferSchema, ITransfer } from "../types/transfer";
import { getFmtTimeline } from "../utils";

transferSchema.pre("save", function () {
  const transfer: ITransfer & Document = this;
  const changes = transfer.getChanges();

  if (changes["$set"]?.deleted === true) {
    transfer.timestamps.deleted = new Date();
  }
  const new_status = changes["$set"]?.status;
  if (!new_status) return;

  transfer.timestamps.updated = new Date();
  transfer.timeline.push(getFmtTimeline(new_status));

  switch (new_status) {
    case "pending":
      transfer.timestamps.requested = new Date();
      break;
    case "in progress":
      transfer.timestamps.started = new Date();
      break;
    case "fulfilled":
      transfer.timestamps.fulfilled = new Date();
      break;
    case "cancelled":
      transfer.timestamps.cancelled = new Date();
      break;
    default:
      break;
  }
});

const Transfer = model<ITransfer>("transfer", transferSchema);

export default Transfer;
