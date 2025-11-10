import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { IUser } from "./user";

// export type IApiKey = {
//   _id: string;
//   key: string;
//   user: Pick<IUser, "_id">;
//   label?: string;
//   date_created: Date;
// };

// export const apikeySchema = new Schema({
//   _id: { type: String, default: () => genString("ap") },
//   key: { type: String, required: true, unique: true },
//   user: { type: { _id: { type: String, required: true } }, required: true },
//   label: { type: String },
//   date_created: { type: Date, default: Date.now },
// });

export type IBanner = {
  _id: string;
  target: {
    user_ids: string[];
    user_roles: IUser["role"][];
    page_paths: string[];
  };
  text: string;
  active: boolean;
  date_created: Date;
};

export const bannerSchema = new Schema({
  _id: { type: String, default: () => genString("ba") },
  target: { type: { _id: false, user_ids: [String], user_roles: [String], page_paths: [String] }, required: true },
  text: { type: String, required: true },
  active: { type: Boolean, default: false },
  date_created: { type: Date, default: Date.now },
});
