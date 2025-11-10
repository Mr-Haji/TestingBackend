import { Types, Schema } from "mongoose";
import { DocumentClient, documentClientSchema } from "./utils";
import { genString } from "../utils";

export type IAutoSMS = {
  _id: string;
  model: "orders";
  status: string;
  content: string;
  active: boolean;
  client?: DocumentClient;
};

export const autoSmsSchema = new Schema({
  _id: { type: String, default: () => genString("au_sms") },
  model: { type: String, required: true },
  status: { type: String, required: true },
  content: { type: String, required: true },
  active: { type: Boolean, default: true },
  client: { type: documentClientSchema, required: false },
});
