import { model } from "mongoose";
import { delivererSchema, IDeliverer } from "../types/deliverer";

// no save
const Deliverer = model<IDeliverer>("deliverer", delivererSchema);

export default Deliverer;
