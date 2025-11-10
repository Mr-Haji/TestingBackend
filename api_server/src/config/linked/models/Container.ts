import { model, Document } from "mongoose";
import { containerSchema, IContainer } from "../types/container";
import { getFmtTimeline } from "../utils";

containerSchema.pre("save", function () {
  const container: IContainer & Document = this;
  const changes = container.getChanges();

  const new_status = changes["$set"]?.status;
  if (!new_status) return;

  container.timestamps.updated = new Date();
  container.timeline.push(getFmtTimeline(new_status));

  switch (new_status) {
    case "sent":
      container.timestamps.sent = new Date();
      break;
    case "arrived":
      container.timestamps.arrived = new Date();
      break;
    case "resolved":
      container.timestamps.resolved = new Date();
      break;
    case "resolved with problems":
      container.timestamps.resolved_with_problems = new Date();
      break;
    case "discarded":
      container.timestamps.discarded = new Date();
      break;
  }
});
const Container = model<IContainer>("container", containerSchema);

export default Container;
