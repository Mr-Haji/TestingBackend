import { model, Document } from "mongoose";
import { IPurge, purgeSchema } from "../types/purge";

purgeSchema.pre("save", function () {
  const purge: IPurge & Document = this;
  const changes = purge.getChanges();

  if (changes["$set"]?.deleted === true) {
    purge.timestamps.deleted = new Date();
  }

  const new_status = changes["$set"]?.status;
  if (!new_status) return;

  switch (new_status) {
    case "pending":
      purge.timestamps.created = new Date();
      break;
    case "in progress":
      purge.timestamps.started = new Date();
      break;
      break;
    case "fulfilled":
      purge.timestamps.fulfilled = new Date();
      break;
    case "cancelled":
      purge.timestamps.cancelled = new Date();
      break;
    default:
      break;
  }
});

const Purge = model<IPurge>("purge", purgeSchema);

export default Purge;
