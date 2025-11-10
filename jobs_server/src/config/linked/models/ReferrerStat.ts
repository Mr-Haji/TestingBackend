import { model } from "mongoose";
import { referrerStatSchema, IReferrerStat } from "../types/referrer_stat";

const ReferrerStat = model<IReferrerStat>("referrer_stat", referrerStatSchema);

export default ReferrerStat;
