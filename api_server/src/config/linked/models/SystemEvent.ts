import { model, Document } from "mongoose";
import { systemEventSchema, ISystemEvent } from "../types/systemEvent";

const SystemEvent = model<ISystemEvent & Document>("systemEvent", systemEventSchema);

export default SystemEvent;