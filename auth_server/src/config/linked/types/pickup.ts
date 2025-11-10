import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { eventSchema, IEvent } from "./events";
import { IMessage, messageSchema } from "./message";
import { IUser } from "./user";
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
  ListWarehouse,
  listTargetSchema,
  listWarehouseSchema,
} from "./utils";

export type IPickup = IBasePickup &
  (PendingPickup | InProgressPickup | FulfillingPickup | ProblemPickup | CancelledPickup | FulfilledPickup);

export const PICKUP_API_VERSION = 1;
export interface IBasePickup {
  _id: string;
  client: DocumentClient;
  timeline: string[];
  messages?: IMessage[];
  events?: IEvent[];
  timestamps: PickupTimestamps;
  desired_date?: Date;
  target?: ListTarget;
  products?: ListProduct[];
  items?: ListItem[];
  deliverer?: ListDeliverer;
  warehouse?: ListWarehouse;
  pinners?: { user_id: string; date: Date }[];
  deleted?: boolean;
  previous_state?: {
    status?: "pending" | "in progress" | "fulfilling" | "fulfilled" | "problem" | "cancelled";
    target?: {
      city?: string;
      zone?: string;
    };
    deliverer?: ListDeliverer;
  };
  tags?: { color: string; date: Date }[];
  items_count?: number;
  needs_packaging?: boolean;
  packaging_type?: string;
  api_version: number;
  rating?: { pickup?: string, support?: string };
  support_requests?: { category: string; sub_category?: string, created_by: Pick<IUser, "_id" | "role" | "name">; date: Date }[];

}

type PaidPickup = {
  type: "paid";
  target: ListTarget;
};

type FreePickup = {
  type: "free";
};

type PendingPickup = PaidPickup & { status: "pending" };

type InProgressPickup = PaidPickup & {
  status: "in progress";
  deliverer: ListDeliverer;
};

type FulfillingPickup = PaidPickup & {
  status: "fulfilling";
  deliverer: ListDeliverer;
  items?: ListItem[];
  products?: ListProduct[];
};

type ProblemPickup = PaidPickup & { status: "problem" };

type CancelledPickup = PaidPickup & { status: "cancelled"; deleted?: boolean };

type FulfilledPickup = {
  status: "fulfilled";
  products: ListProduct[];
  warehouse: ListWarehouse;
  items: ListItem[];
} & (
    | FreePickup
    | (PaidPickup & {
      deliverer: ListDeliverer;
    })
  );

type PickupTimestamps = {
  created: Date;
  updated?: Date;
  requested?: Date;
  started?: Date;
  fulfilled?: Date;
  cancelled?: Date;
  deleted?: Date;
  last_staff_message?: Date;
  last_client_message?: Date;
};

export const pickupSchema = new Schema<IPickup>(
  {
    _id: { type: String, default: () => genString("pi") },
    client: { type: documentClientSchema, required: true },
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
    desired_date: { type: Date },
    status: {
      type: String,
      required: true,
      enum: ["pending", "in progress", "fulfilling", "fulfilled", "problem", "cancelled"],
    },
    type: {
      type: String,
      required: true,
      enum: ["free", "paid"],
    },
    target: {
      _id: false,
      type: listTargetSchema,
    },
    products: {
      _id: false,
      type: [listProductSchema],
    },
    items: {
      type: [listItemSchema],
    },
    deliverer: { type: listDelivererSchema },
    warehouse: { type: listWarehouseSchema },
    deleted: { type: Boolean },
    previous_state: {
      type: {
        status: {
          type: String,
          enum: ["pending", "in progress", "fulfilling", "fulfilled", "problem", "cancelled"],
        },
        deliverer: { type: listDelivererSchema },
        target: {
          _id: false,
          city: { type: String },
          zone: { type: String },
        },
      },
      default: () => ({}),
      select: false,
    },
    support_requests: {
      type: [{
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
        date: { type: Date, default: Date.now }
      }],
      default: []
    },
    timestamps: {
      _id: false,
      created: { type: Date, default: Date.now },
      updated: Date,
      requested: Date,
      started: Date,
      fulfilled: Date,
      cancelled: Date,
      deleted: Date,
      last_staff_message: { type: Date, default: () => new Date(Date.now() * 2) },
      last_client_message: { type: Date, default: () => new Date(Date.now() * 2) },
    },
    pinners: {
      type: [{ _id: false, user_id: { type: String, required: true }, date: { type: Date, default: Date.now } }],
      default: [],
    },
    tags: {
      type: [{ _id: false, color: { type: String, required: true }, date: { type: Date, default: Date.now } }],
      default: [],
    },
    items_count: { type: Number },
    needs_packaging: { type: Boolean },
    packaging_type: { type: String },
    api_version: { type: Number },
    rating: {
      pickup: {
        type: String,
        required: false
      },
      support: {
        type: String,
        required: false
      }
    },
  },
  { minimize: false },

);
