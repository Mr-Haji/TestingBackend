import { model, Document } from "mongoose";
import { itemSchema, IItem } from "../types/item";
import { getFmtTimeline } from "../utils";

itemSchema.pre("save", function () {
  const item: IItem & Document = this;
  const changes = item.getChanges();

  const new_status = changes["$set"]?.status;
  if (!new_status) return;

  item.timeline.push(getFmtTimeline(new_status));
});

const Item = model<IItem>("item", itemSchema);

export default Item;
