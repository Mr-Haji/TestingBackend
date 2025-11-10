import { model } from "mongoose";
import { IPurge, purgeSchema } from "../types/purge";

const Purge = model<IPurge>("purge", purgeSchema);

export default Purge;
