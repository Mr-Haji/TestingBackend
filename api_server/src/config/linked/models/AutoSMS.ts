import { model } from "mongoose";
import { autoSmsSchema, IAutoSMS } from "../types/auto_sms";

const AutoSMS = model<IAutoSMS>("auto_sms", autoSmsSchema);

export default AutoSMS;
