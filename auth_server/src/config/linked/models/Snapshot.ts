import { model } from "mongoose";
import { snapshotSchema, ISnapshot } from "../types/snapshot";

const Snapshot = model<ISnapshot>("snapshot", snapshotSchema);

export default Snapshot;
