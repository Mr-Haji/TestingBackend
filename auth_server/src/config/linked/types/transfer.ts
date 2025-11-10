import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { eventSchema, IEvent } from "./events";
import { IMessage, messageSchema } from "./message";
import { IOrder } from "./order";
import {
  DocumentClient,
  documentClientSchema,
  ListContainer,
  listContainerSchema,
  ListItem,
  listItemSchema,
  ListProduct,
  listProductSchema,
  ListWarehouse,
  listWarehouseSchema,
  MinimalWarehouse,
  minimalWarehouseSchema,
} from "./utils";

export type ITransfer = BaseTransfer & (CancelledTransfer | PendingTransfer | InProgressTransfer | FulfilledTransfer);

export const TRANSFER_API_VERSION = 1;

// status should be completed => fulfilled (instead of just fulfilled)

export type BaseTransfer = {
  _id: string;
  from_city: string;
  to_city: string;
  products: ListProduct[];
  client: DocumentClient;
  timeline: string[];
  from_warehouse: MinimalWarehouse;
  to_warehouse: MinimalWarehouse;
  created_by: "client" | "warehouse";
  timestamps: TransferTimestamps;
  order?: Pick<IOrder, "_id">;
  messages?: IMessage[];
  reserved: boolean;
  items?: ListItem[];
  container?: ListContainer;
  deleted?: boolean;
  pinners?: { user_id: string; date: Date }[];
  events?: IEvent[];
  tags?: { color: string; date: Date }[];
  api_version: number;
  integral?: boolean; // depraecated; tainted + fulfilled is same as !integral
  tainted?: boolean;
  locked_items?: boolean;
};

type ReservedTransfer = { reserved: true; reserved_items: ListItem[] };
type UnreservedTransfer = { reserved: false };

type PendingTransfer = ReservedTransfer & { status: "pending" };

type InProgressTransfer = ReservedTransfer & {
  status: "in progress";
  items: ListProduct[];
  container: ListContainer;
};

type FulfilledTransfer = UnreservedTransfer & {
  status: "fulfilled";
  items: ListProduct[];
  container: ListContainer;
};

type CancelledTransfer = UnreservedTransfer & {
  status: "cancelled";
};

interface TransferTimestamps {
  created: Date;
  updated?: Date;
  requested?: Date;
  started?: Date;
  fulfilled?: Date;
  cancelled?: Date;
  deleted?: Date;
  last_staff_message?: Date;
  last_client_message?: Date;
}

export const transferSchema = new Schema<ITransfer>({
  _id: { type: String, default: () => genString("tr") },
  from_city: { type: String, required: true },
  to_city: { type: String, required: true },
  products: { type: [listProductSchema], required: true },
  timeline: { type: [String] },
  items: { type: [listItemSchema] },
  status: {
    type: String,
    required: true,
    enum: ["pending", "in progress", "fulfilled", "cancelled"],
  },
  from_warehouse: { type: minimalWarehouseSchema, required: true },
  to_warehouse: { type: minimalWarehouseSchema, required: true },
  container: { type: listContainerSchema },
  client: { type: documentClientSchema, required: true },
  created_by: { type: String, required: true, enum: ["client", "warehouse", "auto"] },
  order: { type: { _id: { type: String, required: true } } },
  messages: {
    type: [messageSchema],
    default: [],
    // select: false
  },
  events: {
    type: [eventSchema],
    default: [],
    //  select: false
  },
  deleted: { type: Boolean },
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
  tags: { type: [{ _id: false, color: { type: String, required: true }, date: { type: Date, default: Date.now } }], default: [] },
  api_version: { type: Number },
  integral: { type: Boolean },
  locked_items: { type: Boolean },
  tainted: { type: Boolean },
});
