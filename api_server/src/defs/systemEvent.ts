import { Schema } from "mongoose";

export const systemEventSchema = new Schema({
  timestamp: { type: Date, default: Date.now, required: true },
  data: { type: Schema.Types.Mixed, required: true },
  type: { type: String },
});

export interface ISystemEvent {
  timestamp: Date;
  data: any;
  type: string;
} 