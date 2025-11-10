import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { IUser } from "./user";

export interface INotification {
  _id: string;
  type: "message" | "event";
  en: string;
  fr: string;
  link?: string;
  user: Pick<IUser, "_id" | "name" | "role">;
  seen: boolean;
  push?: boolean;
  timestamps: { created: Date; seen?: Date };
}

export const notificationSchema = new Schema<INotification>({
  _id: { type: String, default: () => genString("no") },
  type: { required: true, type: String, enum: ["message", "event"] },
  en: { required: true, type: String },
  fr: { required: true, type: String },
  link: { required: false, type: String },
  seen: { type: Boolean, default: false },
  push: { type: Boolean, default: false },
  user: {
    required: true,
    type: {
      _id: { type: String, required: true },
      role: { type: String, required: true },
      name: { type: String, required: true },
    },
  },
  timestamps: {
    _id: false,
    created: { type: Date, default: Date.now },
    seen: Date,
  },
});
