import { model, Document } from "mongoose";
import { IPickup, pickupSchema } from "../types/pickup";
import { getFmtTimeline } from "../utils";

pickupSchema.pre("save", function () {
  const pickup: IPickup & Document = this;
  const changes = pickup.getChanges();

  if (changes["$set"]?.deleted === true) {
    pickup.timestamps.deleted = new Date();
  }
  const new_status = changes["$set"]?.status;
  if (!new_status) return;

  pickup.timestamps.updated = new Date();
  pickup.timeline.push(getFmtTimeline(new_status));

  switch (new_status) {
    case "pending":
      pickup.timestamps.requested = new Date();
      break;
    case "in progress":
      pickup.timestamps.started = new Date();
      break;
    case "fulfilled":
      pickup.timestamps.fulfilled = new Date();
      break;
    case "cancelled":
      pickup.timestamps.cancelled = new Date();
      break;
    default:
      break;
  }
});

const Pickup = model<IPickup>("pickup", pickupSchema);

export default Pickup;
