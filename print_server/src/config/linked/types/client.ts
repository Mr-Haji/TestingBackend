import { Schema } from "mongoose";
import { DEFAULT_REFERRAL_RATE } from "../constants";
import { genString } from "../utils";

export interface IClient {
  _id: string;
  brand: { name: string; image: string };
  location: { city: string; address?: string };
  bank: { number: string; name: string; minimum_payout?: number };
  pack: string;
  lock_items?: boolean;
  upsell?: boolean;
  referral?: {
    enabled?: boolean;
    rate?: number;
  };
  referrer_client?: { _id: string };
  assigned_commercial?: { _id: string; name: string; phone: string };
  assigned_followup?: { _id: string; name: string; phone: string };
  date_created: Date;
  tags?: { color: string; date: Date }[];
  tenant?: { _id: string; domain: string };
  api_version: number;
}

export const CLIENT_API_VERSION = 1;

export const clientSchema = new Schema<IClient>({
  _id: { type: String, default: () => genString("cl") },
  location: {
    _id: false,
    city: {
      type: String,
      required: true,
    },
    address: {
      type: String,
    },
  },
  bank: {
    _id: false,
    number: String,
    name: String,
    minimum_payout: Number,
  },
  brand: {
    _id: false,
    name: {
      type: String,
      required: true,
    },
    image: { type: String, default: () => null },
  },
  pack: { type: String, default: "express_pack" },
  minimum_payout: { type: Number, default: 100 },
  referral: {
    _id: false,
    enabled: { type: Boolean, default: false },
    rate: { type: Number, default: DEFAULT_REFERRAL_RATE },
  },
  upsell: { type: Boolean, default: false },
  lock_items: { type: Boolean },
  referrer_client: {
    type: { _id: { type: String, required: true } },
  },
  assigned_commercial: {
    type: {
      _id: { type: String, required: true },
      name: { type: String, required: true },
      phone: { type: String, required: true },
    },
  },
  assigned_followup: {
    type: {
      _id: { type: String, required: true },
      name: { type: String, required: true },
      phone: { type: String, required: true },
    },
  },
  date_created: { type: Date, default: Date.now },
  tags: { type: [{ _id: false, color: { type: String, required: true }, date: { type: Date, default: Date.now } }], default: [] },
  tenant: { type: { _id: { type: String, required: true }, domain: { type: String, required: true } }, required: false },
  api_version: { type: Number },
});
