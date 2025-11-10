import { Document, Schema } from "mongoose";
import { genString } from "../utils";
import { IUser } from "./user";

export interface IMessage extends Document {
  text: string;
  internal: boolean;
  markAsDone: boolean;
  thumbs: string;
  category?: string;
  sub_category?: string;
  user: Pick<IUser, "_id" | "role" | "name" | "image">;
  media?: { kind: "image" | "audio"; link: string };
  seen: { user: Pick<IUser, "_id">; date: Date }[];
  timestamps: { created: Date };
}

export const messageSchema = new Schema<IMessage>({
  _id: { type: String, default: () => genString("me") },
  internal: { type: Boolean, default: false },
  user: {
    type: {
      _id: { type: String, required: true },
      role: { type: String, required: true },
      name: { type: String, required: true },
      image: { type: String },
    },
    required: true,
  },
  text: { type: String, required: true, maxLength: 2000 },
  markAsDone: { type: Boolean, default: false },
  thumbs: { type: String, maxLength: 10, enum: ["up", "down"] },
  category: { type: String },
  sub_category: { type: String },
  seen: {
    _id: false,
    default: [],
    type: [
      {
        user: { _id: { type: String, required: true } },
        date: { type: Date, default: Date.now },
      },
    ],
  },
  media: {
    type: { kind: { type: String, required: true, enum: ["image", "audio"] }, link: { type: String, required: true } },
    required: false,
  },
  timestamps: {
    _id: false,
    created: { type: Date, default: Date.now },
  },
});
