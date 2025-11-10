import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { IUser } from "./user";

export type IApiKey = {
  _id: string;
  key: string;
  user: Pick<IUser, "_id">;
  label?: string;
  date_created: Date;
};

export const apikeySchema = new Schema({
  _id: { type: String, default: () => genString("ap") },
  key: { type: String, required: true, unique: true },
  user: { type: { _id: { type: String, required: true } }, required: true },
  label: { type: String },
  date_created: { type: Date, default: Date.now },
});
