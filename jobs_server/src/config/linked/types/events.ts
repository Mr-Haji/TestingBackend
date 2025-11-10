import { Document, Schema } from "mongoose";
import { genString } from "../utils";
import { IUser } from "./user";

export interface IEvent extends Document {
  en: string;
  fr: string;
  related?: `${relatable} ${string}`;
  related_ids?: string[];
  user?: Pick<IUser, "_id" | "role" | "name">;
  date: Date;
}

type relatable = "order" | "transfer" | "pickup" | "container" | "item" | "warehouse";

export const eventSchema = new Schema<IEvent>({
  _id: { type: String, default: () => genString("ev") },
  en: { type: String, required: true },
  fr: { type: String, required: true },
  related: { type: String },
  related_ids: { type: String },
  user: {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    role: {
      type: String,
      required: true,
      enum: ["client", "deliverer", "warehouse", "followup", "payman", "bot", "admin"],
    },
  },
  date: { type: Date, default: Date.now },
});
