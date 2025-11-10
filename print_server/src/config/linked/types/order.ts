import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { eventSchema, IEvent } from "./events";
import { IMessage, messageSchema } from "./message";
import {
  DocumentClient,
  documentClientSchema,
  ListDeliverer,
  listDelivererSchema,
  ListItem,
  listItemSchema,
  ListProduct,
  listProductSchema,
  ListTarget,
  listTargetSchema,
} from "./utils";

export type IOrder = IBaseOrder &
  (DraftOrder | PendingOrder | ProblemOrder | TransferOrder | PickupOrder | InProgressOrder | FulfilledOrder | CancelledOrder);

export const ORDER_API_VERSION = 1;
export interface IBaseOrder {
  _id: string;
  client: DocumentClient;
  cost: number;
  timeline: string[];
  messages?: IMessage[];
  events?: IEvent[];
  products: ListProduct[];
  status: "draft" | "pending" | "in progress" | "fulfilled" | "problem" | "cancelled" | "awaiting transfer" | "awaiting pickup";
  target: ListTarget;
  timestamps: OrderTimestamps;
  desired_date?: Date;
  reserved: boolean;
  score?: number;
  openable?: boolean;
  variableProducts?: boolean;
  deliverer?: ListDeliverer;
  items?: ListItem[];
  refused?: boolean;
  deleted: boolean;
  pinners?: { user_id: string; date: Date }[];
  tags?: { color: string; date: Date }[];
  earning_settled?: boolean;
  locked_items?: boolean;
  expected_warehouse?: { _id: string; city: string; user: { _id: string; name: string; phone: string; image?: string } };
  api_version: number;
}
export const orderSchema = new Schema<IOrder>({
  _id: { type: String, default: () => genString("or") },
  client: { type: documentClientSchema, required: true },
  deliverer: { type: listDelivererSchema },
  status: {
    type: String,
    required: true,
    enum: ["draft", "pending", "in progress", "fulfilled", "problem", "cancelled", "awaiting transfer", "awaiting pickup"],
  },
  cost: { type: Number, required: true },
  timeline: { type: [String], default: [] },
  messages: {
    type: [messageSchema],
    default: [],
    // select: false
  },
  events: {
    type: [eventSchema],
    default: [],
    // select: false
  },
  products: { _id: false, type: [listProductSchema], required: true },
  target: { _id: false, type: listTargetSchema, required: true },
  items: { type: [listItemSchema] },
  desired_date: { type: Date },
  reserved: { type: Boolean, required: true },
  variableProducts: { type: Boolean, default: false },
  openable: { type: Boolean, default: true },
  score: { type: Number },
  refused: { type: Boolean },
  earning_settled: { type: Boolean },
  locked_items: { type: Boolean },
  deleted: { type: Boolean, default: false },
  pinners: {
    type: [{ _id: false, user_id: { type: String, required: true }, date: { type: Date, default: Date.now } }],
    default: [],
  },
  tags: { type: [{ _id: false, color: { type: String, required: true }, date: { type: Date, default: Date.now } }], default: [] },
  api_version: { type: Number },
  expected_warehouse: {
    type: {
      _id: { type: String, required: true },
      city: { type: String, required: true },
      user: {
        type: {
          _id: { type: String, required: true },
          name: { type: String, required: true },
          phone: { type: String, required: true },
          image: { type: String },
        },
        required: true,
      },
    },
    required: false,
  },
  timestamps: {
    _id: false,
    created: { type: Date, default: Date.now },
    updated: Date,
    last_staff_message: { type: Date, default: () => new Date(Date.now() * 2) },
    last_client_message: { type: Date, default: () => new Date(Date.now() * 2) },
    awaiting_pickup: Date,
    awaiting_transfer: Date,
    redrafted: Date,
    requested: Date,
    started: Date,
    interrupted: Date,
    fulfilled: Date,
    cancelled: Date,
    deleted: Date,
  },
});

type ReservedOrder = {
  reserved: boolean; // true
};

type UnreservedOrder = {
  reserved: boolean; // false
};

// type DraftOrder = (ReservedOrder | UnreservedOrder) & {
//   status: "draft";
// };

type DraftOrder = UnreservedOrder & {
  status: "draft";
};

type PendingOrder = ReservedOrder & {
  status: "pending";
};

type ProblemOrder = (ReservedOrder | UnreservedOrder) & { status: "problem" };

type InProgressOrder = ReservedOrder & {
  status: "in progress";
  items: ListItem[];
  deliverer: ListDeliverer;
};

type FulfilledOrder = UnreservedOrder & {
  status: "fulfilled";
  items: ListItem[];
  deliverer: ListDeliverer;
};

type CancelledOrder = UnreservedOrder & {
  status: "cancelled";
  deleted: boolean;
  refused: boolean;
};

type TransferOrder = UnreservedOrder & {
  status: "awaiting transfer";
};

type PickupOrder = UnreservedOrder & {
  status: "awaiting pickup";
};

interface OrderTimestamps {
  created: Date;
  redrafted?: Date;
  requested?: Date;
  started?: Date;
  interrupted?: Date;
  fulfilled?: Date;
  cancelled?: Date;
  deleted?: Date;
  updated?: Date;
  awaiting_pickup?: Date;
  awaiting_transfer?: Date;
  last_staff_message?: Date;
  last_client_message?: Date;
}
