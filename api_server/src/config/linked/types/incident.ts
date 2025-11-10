import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { IUser } from "./user";

export type IIncident = {
  _id: string;
  message?: string;
  full_error: string;
  user_agent?: string;
  url?: string;
  user?: Pick<IUser, "_id" | "email" | "role">;
  date: Date;
};

export const incidentSchema = new Schema<IIncident>({
  _id: { type: String, default: () => genString("in") },
  message: { type: String },
  full_error: { type: String },
  user_agent: { type: String },
  url: { type: String },
  user: {
    type: {
      _id: { type: String, required: true },
      email: { type: String, required: true },
      role: { type: String, required: true },
    },
    required: false,
  },
  date: { type: Date, default: Date.now },
});
