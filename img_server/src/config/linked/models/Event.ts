import { model } from "mongoose";
import { eventSchema, IEvent } from "../types/events";

const Event = model<IEvent>("event", eventSchema);

export default Event;
