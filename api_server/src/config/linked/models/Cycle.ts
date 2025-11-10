import { Document, model } from "mongoose";
import { cycleSchema, ICycle } from "../types/cycle";

cycleSchema.pre("save", function () {
  const cycle: ICycle & Document = this;
  const changes = cycle.getChanges();
  if (cycle.to?.account === "client") {
    if (
      typeof cycle.total === "number" &&
      typeof cycle.to.client.bank.minimum_payout === "number" &&
      typeof cycle.ready === "boolean"
    ) {
      cycle.ready = cycle.total >= (cycle.to.client.bank.minimum_payout || 100);
    }
  }
  const new_status = changes["$set"]?.status;
  if (!new_status) return;
  switch (new_status) {
    case "sent":
      cycle.timestamps.sent = new Date();
      break;
    case "paid":
      cycle.timestamps.paid = new Date();
      break;
    default:
      break;
  }
});

const Cycle = model<ICycle>("cycle", cycleSchema);

export default Cycle;
