import { model } from "mongoose";
import { messageSchema, IMessage } from "../types/message";

const Message = model<IMessage>("message", messageSchema);

export default Message;
