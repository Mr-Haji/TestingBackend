import { autoMessageSchema, IAutoMessage } from "@defs/auto_message";
import { model } from "mongoose";

const AutoMessage = model<IAutoMessage>("AutoMessage", autoMessageSchema);

export default AutoMessage;
