import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { IUser } from "./user";

export type IAdminPayment = {
  _id: string;
  amount: number;
  type: "admin";
  status: "draft" | "fulfilled";
  description: string;
  created_by: Pick<IUser, "_id" | "role" | "name">;
  file: string;
  medium: "cash" | "bank";
  timestamps: { created: Date };
};

export const adminPaymentSchema = new Schema<IAdminPayment>({
  _id: { type: String, default: () => genString("ad") },
  file: { type: String },
  medium: { type: String, required: true, enum: ["cash", "bank"] },
  status: {
    type: String,
    required: true,
    enum: ["fulfilled", "draft"],
  },
  type: {
    type: String,
    required: true,
    enum: ["admin"],
  },
  amount: { type: Number, required: true },
  description: { type: String },
  created_by: {
    required: false,
    type: {
      _id: { type: String, required: true },
      role: { type: String, required: true },
      name: { type: String, required: true },
    },
  },
  timestamps: {
    _id: false,
    created: { type: Date, default: Date.now },
  },
});
