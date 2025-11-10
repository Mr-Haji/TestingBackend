import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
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
import { eventSchema, IEvent } from "./events";
import { IMessage, messageSchema } from "./message";
import { IUser } from "./user";

export const PURGE_API_VERSION = 1;

export type IPurge = IBasePurge & (PendingPurge | InProgressPurge | FulfilledPurge | CancelledPurge);

export interface IBasePurge {
  _id: string;
  client: DocumentClient;
  warehouse: MinimalWarehouse;
  description?: string;
  events?: IEvent[];
  timestamps: PurgeTimestamps;
  target?: ListTarget;
  products?: ListProduct[];
  deliverer?: ListDeliverer;
  items?: ListItem[];
  deleted?: boolean;
  desired_date?: Date;
  created_by: "warehouse" | "client";
  api_version: number;
  show_client?: boolean;
  messages?: IMessage[]; // Updated message property to use IMessage[]
  rating?: { pickup?: string, support?: string };
  support_requests?: { category: string; sub_category: string; created_by: Pick<IUser, "_id" | "role" | "name">; date: Date }[];
  is_printed?: boolean;
}

type DeliveredPurge = {
  kind: "delivered";
  target: ListTarget;
};

type OnsitePurge = {
  kind: "onsite";
};

type PendingPurge = DeliveredPurge & { status: "pending" };

type InProgressPurge = DeliveredPurge & {
  status: "in progress";
  deliverer: ListDeliverer;
};

type FulfilledPurge = {
  status: "fulfilled";
  products: ListProduct[];
  warehouse: MinimalWarehouse;
  items: ListItem[];
} & (
    | OnsitePurge
    | (DeliveredPurge & {
      deliverer: ListDeliverer;
    })
  );

type CancelledPurge = DeliveredPurge & { status: "cancelled"; deleted?: boolean };

type PurgeTimestamps = {
  created: Date;
  started?: Date;
  fulfilled?: Date;
  cancelled?: Date;
  deleted?: Date;
  last_staff_message?: Date;
  last_client_message?: Date;
};

export const purgeSchema = new Schema<IPurge>({
  _id: { type: String, default: () => genString("pu") },
  description: { type: String, default: "" },
  client: { type: documentClientSchema, required: true },
  warehouse: { type: minimalWarehouseSchema, required: true },
  deliverer: { type: listDelivererSchema },
  products: { type: [listProductSchema] },
  items: { type: [listItemSchema] },
  events: { type: [eventSchema], default: [] },
  timestamps: {
    _id: false,
    created: { type: Date, default: Date.now },
    started: Date,
    fulfilled: Date,
    cancelled: Date,
    deleted: Date,
  },
  status: {
    type: String,
    required: true,
    enum: ["pending", "in progress", "fulfilled", "cancelled"],
  },
  kind: {
    type: String,
    required: true,
    enum: ["onsite", "delivered"],
  },
  created_by: {
    type: String,
    required: true,
    enum: ["client", "warehouse"],
  },
  target: {
    _id: false,
    type: listTargetSchema,
  },
  api_version: { type: Number },
  deleted: { type: Boolean },
  show_client: { type: Boolean },
  desired_date: { type: Number },
  messages: { type: [messageSchema], default: [] }, // Updated message property to use messageSchema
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
  is_printed: { type: Boolean, default: false },
});
