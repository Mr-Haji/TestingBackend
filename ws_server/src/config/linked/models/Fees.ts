import { model } from "mongoose";
import { feesSchema, IFees } from "../types/fees";

const Fees = model<IFees>("fees", feesSchema);

export default Fees;
