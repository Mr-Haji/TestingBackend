import { Schema } from "mongoose";
import { ITenant } from "./tenant";

export interface IFollowup {
  options: { cities: string[], warehouses?: string[] };
  tenant?: Pick<ITenant, "_id">;
}

export const followupSchema = new Schema<IFollowup>({
  _id: false,
  options: {
    cities: { type: [String], default: [], required: true },
    warehouses: { type: [String], default: [], required: true },
  },
  tenant: { type: { _id: { type: String, required: true } } },
});
