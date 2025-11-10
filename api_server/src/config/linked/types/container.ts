import { Schema } from "mongoose";
import { genString } from "../utils";
import { eventSchema, IEvent } from "./events";
import { IMessage, messageSchema } from "./message";
import { ITransfer } from "./transfer";
import { ListItem, listItemSchema, ListWarehouse, listWarehouseSchema } from "./utils";

export type IContainer = {
  _id: string;
  from_warehouse: ListWarehouse;
  to_warehouse: ListWarehouse;
  timeline: string[];
  status: "pending" | "sent" | "arrived" | "resolved" | "discarded" | "resolved with problems";
  events?: IEvent[];
  transfers: Required<Pick<ITransfer, "_id" | "to_city" | "from_city" | "items">>[];
  messages?: IMessage[];
  timestamps: ContainerTimestamps;
  pinners?: { user_id: string; date: Date }[];
};

type ContainerTimestamps = {
  created: Date;
  updated?: Date;
  sent?: Date;
  arrived?: Date;
  resolved?: Date;
  resolved_with_problems?: Date;
  discarded?: Date;
  last_staff_message?: Date;
  last_client_message?: Date;
};

const transferSchema = new Schema({
  _id: { type: String, required: true },
  to_city: { type: String, required: true },
  from_city: { type: String, required: true },
  items: { type: [listItemSchema], required: true },
});

export const containerSchema = new Schema<IContainer>({
  _id: { type: String, default: () => genString("co") },
  from_warehouse: { type: listWarehouseSchema, required: true },
  to_warehouse: { type: listWarehouseSchema, required: true },
  timeline: { type: [String], default: [] },
  pinners: {
    type: [{ _id: false, user_id: { type: String, required: true }, date: { type: Date, default: Date.now } }],
    default: [],
  },
  transfers: { type: [transferSchema], default: [] },
  status: {
    type: String,
    required: true,
    enum: ["pending", "sent", "arrived", "resolved", "discarded", "resolved with problems"],
  },
  messages: {
    type: [messageSchema],
    default: [],
    // select: false,
  },
  events: {
    type: [eventSchema],
    default: [],
    // select: false,
  },
  timestamps: {
    _id: false,
    created: { type: Date, default: Date.now },
    updated: Date,
    sent: Date,
    arrived: Date,
    resolved: Date,
    resolved_with_problems: Date,
    discarded: Date,
    last_staff_message: Date,
    last_client_message: Date,
  },
});
