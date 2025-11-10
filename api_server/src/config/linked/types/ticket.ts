import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { eventSchema, IEvent } from "./events";
import { IMessage, messageSchema } from "./message";
import { IUser } from "./user";
import { DocumentClient, documentClientSchema } from "./utils";

export const TICKET_API_VERSION = 1;

export interface ITicket {
  _id: string;
  title: string;
  status: "opened" | "closed" | "urgent" | "stalled";
  messages?: IMessage[];
  client: DocumentClient;
  followup?: Pick<IUser, "_id" | "name" | "phone" | "image">;
  events?: IEvent[];
  tags?: { color: string; date: Date }[];
  timestamps: TicketTimestamps;
  api_version: number;
  rating?: {support?: string };
  support_requests?: { category: string; sub_category?: string, created_by: Pick<IUser, "_id" | "role" | "name">; date: Date }[];

}

type TicketTimestamps = {
  created: Date;
  opened: Date;
  last_staff_message?: Date;
  last_client_message?: Date;
  closed?: Date;
  stalled?: Date;
  updated?: Date;
  affirmed?: Date;
};

export const ticketSchema = new Schema<ITicket>(
  {
    _id: { type: String, default: () => genString("ti") },
    title: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: ["opened", "closed", "urgent", "stalled"],
    },
    messages: {
      type: [messageSchema],
      default: [],
      // select: false
    },
    tags: {
      type: [{ _id: false, color: { type: String, required: true }, date: { type: Date, default: Date.now } }],
      default: [],
    },
    client: { type: documentClientSchema, required: true },
    followup: {
      type: {
        _id: { type: String, required: true },
        name: { type: String, required: true },
        phone: { type: String, required: true },
        image: { type: String },
      },
      required: false,
    },
    events: {
      type: [eventSchema],
      default: [],
      // select: false
    },
    rating: {
    
      support: {
        type: String,
        required: false
      }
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
      last_staff_message: { type: Date, default: () => new Date(Date.now() * 2) },
      last_client_message: { type: Date, default: () => new Date(Date.now() * 2) },
      opened: Date,
      closed: Date,
      stalled: Date,
      affirmed: Date,
      updated: Date,
    },
    api_version: { type: Number },
  },
  { minimize: false }
);
