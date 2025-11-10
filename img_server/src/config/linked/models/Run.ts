import { model } from "mongoose";
import { runSchema, IRun } from "../types/run";

const Run = model<IRun>("run", runSchema);

export default Run;
