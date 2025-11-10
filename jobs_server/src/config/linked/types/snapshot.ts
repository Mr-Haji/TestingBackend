import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";

export interface ISnapshot {
  _id: string;
  filename: string;
  description: string;
  date_created: Date;
  isDefault?: boolean;
}

export const snapshotSchema = new Schema({
  _id: { type: String, default: () => genString("sn") },
  filename: { type: String, required: true, unique: true },
  description: { type: String, default: "" },
  date_created: { type: Date, default: Date.now },
  isDefault: { type: Boolean, default: false },
});
