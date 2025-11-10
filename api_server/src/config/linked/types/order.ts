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

interface IFingerprintAudio {
  sampleHash: number;
  oscillator: string;
  maxChannels: number;
  channelCountMode: string;
}

interface IFingerprintCanvas {
  commonImageDataHash: string;
}

interface IFingerprintHardware {
  videocard: {
    vendor: string;
    renderer: string;
    version: string;
    shadingLanguageVersion: string;
  };
  architecture: number;
  deviceMemory: string;
  jsHeapSizeLimit: number;
}

interface IFingerprintLocales {
  languages: string;
  timezone: string;
}

interface IFingerprintPermissions {
  [key: string]: string;
}

interface IFingerprintPlugins {
  plugins: string[];
}

interface IFingerprintScreen {
  is_touchscreen: boolean;
  maxTouchPoints: number;
  colorDepth: number;
  mediaMatches: string[];
}

interface IFingerprintSystem {
  platform: string;
  cookieEnabled: boolean;
  productSub: string;
  product: string;
  useragent: string;
  hardwareConcurrency: number;
  browser: {
    name: string;
    version: string;
  };
  applePayVersion: number;
}

interface IFingerprintWebgl {
  commonImageHash: string;
}

interface IFingerprintMath {
  acos: number;
  asin: number;
  atan: number;
  cos: number;
  cosh: number;
  e: number;
  largeCos: number;
  largeSin: number;
  largeTan: number;
  log: number;
  pi: number;
  sin: number;
  sinh: number;
  sqrt: number;
  tan: number;
  tanh: number;
}

interface IFingerprintData {
  audio?: IFingerprintAudio;
  canvas?: IFingerprintCanvas;
  fonts?: Record<string, number>;
  hardware?: IFingerprintHardware;
  locales?: IFingerprintLocales;
  permissions?: IFingerprintPermissions;
  plugins?: IFingerprintPlugins;
  screen?: IFingerprintScreen;
  system?: IFingerprintSystem;
  webgl?: IFingerprintWebgl;
  math?: IFingerprintMath;
}

export interface IOrderTrace {
  timestamp: Date;
  old?: any;
  changes?: any;
  userId?: string;
  userEmail?: string;
  message?: string;
  fingerprint?: string;
  fingerprintData?: IFingerprintData;
  clientIP?: string;
}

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
  show_client?: boolean;
  traces?: IOrderTrace[];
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
  traces: {
    type: [{
      timestamp: { type: Date, required: true },
      old: { type: Schema.Types.Mixed },
      changes: { type: Schema.Types.Mixed },
      userId: { type: String },
      userEmail: { type: String },
      message: { type: String },
      fingerprint: { type: String },
      fingerprintData: {
        type: {
          audio: {
            sampleHash: { type: Number },
            oscillator: { type: String },
            maxChannels: { type: Number },
            channelCountMode: { type: String }
          },
          canvas: {
            commonImageDataHash: { type: String }
          },
          fonts: { type: Schema.Types.Mixed },
          hardware: {
            videocard: {
              vendor: { type: String },
              renderer: { type: String },
              version: { type: String },
              shadingLanguageVersion: { type: String }
            },
            architecture: { type: Number },
            deviceMemory: { type: String },
            jsHeapSizeLimit: { type: Number }
          },
          locales: {
            languages: { type: String },
            timezone: { type: String }
          },
          permissions: { type: Schema.Types.Mixed },
          plugins: {
            plugins: { type: [String] }
          },
          screen: {
            is_touchscreen: { type: Boolean },
            maxTouchPoints: { type: Number },
            colorDepth: { type: Number },
            mediaMatches: { type: [String] }
          },
          system: {
            platform: { type: String },
            cookieEnabled: { type: Boolean },
            productSub: { type: String },
            product: { type: String },
            useragent: { type: String },
            hardwareConcurrency: { type: Number },
            browser: {
              name: { type: String },
              version: { type: String }
            },
            applePayVersion: { type: Number }
          },
          webgl: {
            commonImageHash: { type: String }
          },
          math: {
            acos: { type: Number },
            asin: { type: Number },
            atan: { type: Number },
            cos: { type: Number },
            cosh: { type: Number },
            e: { type: Number },
            largeCos: { type: Number },
            largeSin: { type: Number },
            largeTan: { type: Number },
            log: { type: Number },
            pi: { type: Number },
            sin: { type: Number },
            sinh: { type: Number },
            sqrt: { type: Number },
            tan: { type: Number },
            tanh: { type: Number }
          }
        }
      },
      clientIP: { type: String }
    }],
    default: []
  },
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
  show_client: { type: Boolean,default: false },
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
