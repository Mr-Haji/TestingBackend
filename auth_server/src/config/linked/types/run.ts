import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";

export interface IRun {
  _id: string;
  job_name: string;
  date_executed: Date;
  trigger: "auto" | "manual";
  success: boolean;
  logs?: string;
}

export const runSchema = new Schema<IRun>({
  _id: { type: String, default: () => genString("run") },
  job_name: { type: String, required: true },
  trigger: { type: String, required: true, enum: ["auto", "manual"] },
  success: { type: Boolean, required: true },
  date_executed: { type: Date, default: Date.now },
  logs: String,
});
