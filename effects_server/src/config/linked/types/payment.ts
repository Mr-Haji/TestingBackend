import { Document, Schema } from "mongoose";
import { IUser } from "./user";
import { IClient } from "./client";
import { IWarehouse } from "./warehouse";
import { IOrder } from "./order";
import { ITransfer } from "./transfer";
import { IBasePickup, IPickup } from "./pickup";
import { genString } from "../utils";
import { IPurge } from "./purge";

export type IPayment = TransferPayment | PickupPayment | WarehousingPayment | OtherPayment | OrderPayment | SmsPayement;

export interface IBasePayment {
  _id: string;
  amount: number;
  description: string;
  details?: { [key: string]: number };
  timestamps: PaymentTimestamps;
  order?: Pick<IOrder, "_id">;
  purge?: Pick<IPurge, "_id">;
  transfer?: Pick<ITransfer, "_id">;
  pickup?: Pick<IPickup, "_id">;
  bonusable?: boolean;
}

interface PaymentTimestamps {
  created: Date;
  fulfilled?: Date;
  cancelled?: Date;
}

type OrderPayment = IBasePayment & {
  type: "order";
  order: Pick<IOrder, "_id">;
  status: "pending" | "fulfilled";
};

type TransferPayment = IBasePayment & {
  type: "transfer";
  transfer: Pick<ITransfer, "_id">;
  status: "fulfilled";
};

type PickupPayment = IBasePayment & {
  type: "pickup";
  pickup: Pick<IPickup, "_id">;
  status: "fulfilled";
};

type WarehousingPayment = IBasePayment & { type: "warehousing"; status: "fulfilled" };

type OtherPayment = IBasePayment & {
  type: "other";
  status: "draft" | "fulfilled" | "cancelled";
  order?: Pick<IOrder, "_id">;
  created_by?: Pick<IUser, "_id" | "role" | "name">;
  bonus?: boolean;
};

type SmsPayement = IBasePayment & {
  type: "sms";
  bonusable?: boolean;
  status: "fulfilled";
};

export const paymentSchema = new Schema<IPayment>({
  _id: { type: String, default: () => genString("pa") },
  status: {
    type: String,
    required: true,
    enum: ["draft", "pending", "fulfilled", "cancelled"],
  },
  type: {
    type: String,
    required: true,
    enum: ["order", "transfer", "pickup", "warehousing", "other", "sms"],
  },
  amount: { type: Number, required: true },
  description: { type: String, required: true },
  details: Schema.Types.Mixed, // change to include details
  created_by: {
    required: false,
    type: {
      _id: { type: String, required: true },
      role: { type: String, required: true },
      name: { type: String, required: true },
    },
  },
  order: { type: { _id: { type: String, required: true } } },
  purge: { type: { _id: { type: String, required: true } } },
  transfer: { type: { _id: { type: String, required: true } } },
  pickup: { type: { _id: { type: String, required: true } } },
  bonus: Boolean,
  bonusable: Boolean,
  timestamps: {
    _id: false,
    created: { type: Date, default: Date.now },
    fulfilled: Date,
    cancelled: Date,
  },
});
