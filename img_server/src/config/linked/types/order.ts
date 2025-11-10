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
  MinimalWarehouse,
  minimalWarehouseSchema,
} from "./utils";
import { IUser } from "./user";
import { IPayment } from "./payment";
import { IItem } from "./item";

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
  warehouse?: MinimalWarehouse;
  deliverer?: ListDeliverer;
  items?: ListItem[];
  refused?: boolean;
  deleted: boolean;
  pinners?: { user_id: string; date: Date }[];
  printers?: { user_id: string }[];
  tags?: { color: string; date: Date }[];
  earning_settled?: boolean;
  locked_items?: boolean;
  api_version: number;
  items_returned?: boolean;
  rating?: { order?: string; support?: string };
  support_requests?: { category: string; sub_category: string; created_by: Pick<IUser, "_id" | "role" | "name">; date: Date }[];
  replacing_order?: { _id: string; item_ids: string[] }; // order that is to be replaced
  replacement_order?: { _id: string }; // order that has replaced this order
  tracked_items: { _id: string; status: IItem["status"]; isHome: boolean; newOrder?: string }[];
  payments_made?: boolean;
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
  tracked_items: {
    type: [
      {
        _id: { type: String, required: true },
        status: { type: String, required: true },
        isHome: { type: Boolean },
        newOrder: { type: String },
      },
    ],
  },
  desired_date: { type: Date },
  reserved: { type: Boolean, required: true },
  variableProducts: { type: Boolean, default: false },
  openable: { type: Boolean, default: true },
  score: { type: Number },
  refused: { type: Boolean },
  earning_settled: { type: Boolean },
  locked_items: { type: Boolean },
  items_returned: { type: Boolean },
  deleted: { type: Boolean, default: false },
  payments_made: { type: Boolean },
  pinners: {
    type: [{ _id: false, user_id: { type: String, required: true }, date: { type: Date, default: Date.now } }],
    default: [],
  },
  printers: {
    type: [{ _id: false, user_id: { type: String, required: true } }],
    default: [],
  },
  tags: {
    type: [{ _id: false, color: { type: String, required: true }, date: { type: Date, default: Date.now } }],
    default: [],
  },
  api_version: { type: Number },
  warehouse: {
    type: minimalWarehouseSchema,
    required: false,
  },
  rating: {
    order: {
      type: String,
      required: false,
    },
    support: {
      type: String,
      required: false,
    },
  },
  support_requests: {
    type: [
      {
        _id: false,
        category: { type: String, required: true },
        sub_category: { type: String },
        created_by: {
          required: false,
          type: {
            _id: { type: String, required: true },
            role: { type: String, required: true },
            name: { type: String, required: true },
          },
        },
        date: { type: Date, default: Date.now },
      },
    ],
    default: [],
  },
  replacing_order: {
    type: { _id: { type: String, required: true }, item_ids: { type: [String], required: true } },
  },
  replacement_order: {
    type: { _id: { type: String, required: true } },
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
