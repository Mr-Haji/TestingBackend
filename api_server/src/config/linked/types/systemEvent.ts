import { Document, Schema } from "mongoose";
import { genString } from "../utils";

export const systemEventSchema = new Schema({
  _id: { type: String, default: () => genString("sysev") },
  timestamp: { type: Date, default: Date.now, required: true },
  data: { type: Schema.Types.Mixed, required: true },
});

export interface ISystemEvent extends Document {
  _id: string;
  timestamp: Date;
  data: any;
} 