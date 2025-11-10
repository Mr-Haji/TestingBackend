import { Schema } from "mongoose";
import { DEFAULT_REFERRAL_RATE, DEFAULT_SMS_RATE } from "../constants";
import { genString } from "../utils";

export interface IClient {
  _id: string;
  brand: { name: string; image: string };
  location: { city: string; address?: string };
  bank: { number: string; name: string; minimum_payout?: number; last_updated?: Date; update_acknowledged: boolean };
  pending_bank?: { number?: string; name?: string };
  pack: string;
  lock_items?: boolean;
  display_warehouse_deliverer_contact?: boolean;
  display_client_team_member_contact?: boolean;
  disable_connect_as_client_from_commercial?: boolean;
  upsell?: boolean;
  referral?: {
    enabled?: boolean;
    rate?: number;
  };
  sms?: {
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
    last_updated: Date,
    update_acknowledged: Boolean,
  },
  pending_bank: {
    _id: false,
    number: String,
    name: String,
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
  minimum_payout: { type: Number, default: 100 }, // ? not in type
  referral: {
    _id: false,
    enabled: { type: Boolean, default: false },
    rate: { type: Number, default: DEFAULT_REFERRAL_RATE },
  },
  sms: {
    _id: false,
    enabled: { type: Boolean, default: false },
    rate: { type: Number, default: DEFAULT_SMS_RATE },
  },
  upsell: { type: Boolean, default: false },
  lock_items: { type: Boolean },
  display_warehouse_deliverer_contact: { type: Boolean, default: true },
  display_client_team_member_contact: { type: Boolean, default: true },
  disable_connect_as_client_from_commercial: { type: Boolean, default: false },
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
