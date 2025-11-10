import { Schema } from "mongoose";
import { genString } from "../utils";
import { IClient } from "./client";

export interface IReferrerStat {
  client: Pick<IClient, "_id">;
  referrals: Array<{
    client: Pick<IClient, "_id" | "date_created">;
    fulfilled_orders: number;
    total_earned: number;
    timeline: { order_id: string; rate: number }[];
  }>;
}

export const referralStatSchema = new Schema<IReferrerStat["referrals"]>({
  _id: false,
  client: { _id: { type: String, required: true }, date_created: { type: Date, required: true } },
  fulfilled_orders: { type: Number, default: 0 },
  total_earned: { type: Number, default: 0 },
  timeline: {
    type: [{ _id: false, order_id: { type: String, required: true }, rate: { type: Number, required: true } }],
    default: [],
  },
});

export const referrerStatSchema = new Schema<IReferrerStat>({
  _id: { type: String, default: () => genString("rf") },
  client: { type: { _id: { type: String, required: true } }, required: true },
  referrals: { type: [referralStatSchema], default: [] },
});
