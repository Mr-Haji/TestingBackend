import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { IUser } from "./user";

export type ISupportCategory = {
  _id: string;
  category: string;
  sub_categories: string[],
  target: {
    user_roles: IUser["role"][];
    pages: string[]
  };
  active: boolean;
  date_created: Date;
};

export const supportCategorySchema = new Schema({
  _id: { type: String, default: () => genString("sc") },
  category: { type: String, required: true },
  sub_categories: { type: [String] },
  target: { type: { _id: false, user_roles: [String], pages: [String] }, required: true },
  active: { type: Boolean, default: false },
  date_created: { type: Date, default: Date.now },
});
