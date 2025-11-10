import { Schema } from "mongoose";
import { genString } from "../utils";
import { IContainer } from "./container";
import { eventSchema, IEvent } from "./events";
import { IOrder } from "./order";
import { IPickup } from "./pickup";
import { IProduct } from "./product";
import { IPurge } from "./purge";
import { ITransfer } from "./transfer";
import { ItemClient, itemClientSchema, ListDeliverer, listDelivererSchema, ListWarehouse, listWarehouseSchema } from "./utils";
import { IWarehouse } from "./warehouse";

export type IItem =
  | AvailableItem
  | PickupItem
  | CreatedItem
  | TransferItem
  | ReturnItem
  | DelivererItem
  | DeliveredItem
  | MissingItem;

export const ITEM_API_VERSION = 1;

export type ItemWarehouse = {};
export type ItemDeliverer = {};

interface IBaseItem {
  _id: string;
  product: Pick<IProduct, "_id" | "name" | "image" | "refr">;
  client: ItemClient;
  timestamps: { created: Date; entered?: Date };
  events?: IEvent[];
  last_event?: IEvent;
  //   remove and use _id and cached getWarehouseData()
  warehouse?: ListWarehouse;
  timeline: string[];
  deliverer?: ListDeliverer;
  pickup?: ItemPickup;
  order?: ItemOrder;
  transfer?: ItemTransfer;
  reserved_order?: ItemOrder;
  reserved_transfer?: ItemTransfer;
  locked_order?: { _id: string };
  container?: Pick<IContainer, "_id" | "to_warehouse" | "from_warehouse">;
  // remove and use mongo 6.0 change stream fullDocumentBeforeChange
  previous_state?: {
    status?: string;
    deliverer?: ListDeliverer;
    warehouse?: ListWarehouse;
    transfer?: ItemTransfer;
    order?: ItemOrder;
  };
  api_version: number;
  expected_warehouse?: Pick<IWarehouse, "_id" | "city">;
  replacement_order?: { _id: string };
  last_inventory_scan: {
    timestamp: Date;
    user: {
      _id: string;
      name: string;
    };
  };
}

type AvailableItem = IBaseItem & {
  status: "available";
  pickup: ItemPickup;
  reserved_order?: ItemOrder;
  reserved_transfer?: ItemTransfer;
};

type CreatedItem = IBaseItem & {
  status: "awaiting pickup";
  pickup: ItemPickup;
};

type PickupItem = IBaseItem & {
  status: "undergoing pickup";
  pickup: ItemPickup;
};

type TransferItem = IBaseItem & {
  status: "undergoing transfer";
  transfer: ItemTransfer;
  container: Pick<IContainer, "_id" | "to_warehouse" | "from_warehouse">;
};

type ReturnItem = IBaseItem & {
  status: "returned";
  purge: Pick<IPurge, "_id">;
};

type DelivererItem = IBaseItem & {
  status: "with deliverer";
  deliverer: ListDeliverer;
};

type DeliveredItem = IBaseItem & {
  status: "delivered";
  order: ItemOrder;
};

type MissingItem = IBaseItem & {
  status: "missing";
  deliverer?: ListDeliverer;
  pickup?: ItemPickup;
  order?: ItemOrder;
  transfer?: ItemTransfer;
  container?: Pick<IContainer, "_id" | "to_warehouse" | "from_warehouse">;
};

export type ItemTransfer = Pick<ITransfer, "_id" | "to_city" | "from_city">;
export type ItemOrder = Pick<IOrder, "_id" | "target">;
export type ItemPickup = Pick<IPickup, "_id">;

const itemOrderSchema = new Schema<ItemOrder>({
  _id: { type: String, required: true },
  target: {
    _id: false,
    city: { type: String, required: true },
    zone: { type: String },
  },
});

const itemTransferSchema = new Schema<ItemTransfer>({
  _id: { type: String, required: true },
  to_city: { type: String, required: true },
  from_city: { type: String, required: true },
});

const itemPickupSchema = new Schema<ItemPickup>({
  _id: { type: String, required: true },
});

export const itemSchema = new Schema<IItem>(
  {
    _id: { type: String, default: () => genString("it") },
    status: {
      type: String,
      required: true,
      enum: [
        "awaiting pickup",
        "undergoing pickup",
        "undergoing transfer",
        "available",
        "with deliverer",
        "returned",
        "delivered",
      ],
    },
    timeline: { type: [String], default: [] },
    product: {
      required: true,
      type: {
        _id: {
          type: String,
          required: true,
        },
        name: { type: String, required: true },
        image: { type: String },
        refr: { type: String },
      },
    },
    client: { required: true, type: itemClientSchema },
    warehouse: {
      type: listWarehouseSchema,
    },
    deliverer: {
      type: listDelivererSchema,
    },
    order: {
      type: itemOrderSchema,
    },
    transfer: {
      type: itemTransferSchema,
    },
    reserved_order: {
      type: itemOrderSchema,
    },
    locked_order: {
      type: {
        _id: { type: String, required: true },
      },
    },
    reserved_transfer: {
      type: itemTransferSchema,
    },
    pickup: {
      type: itemPickupSchema,
    },
    purge: {
      type: {
        _id: { type: String, required: true },
      },
    },
    container: {
      type: {
        _id: { type: String, required: true },
        to_warehouse: { type: String, required: true },
        from_warehouse: { type: String, required: true },
      },
    },
    replacement_order: {
      type: {
        _id: { type: String, required: true },
      },
    },
    previous_state: {
      select: false,
      default: () => ({}),
      type: {
        status: {
          type: String,
          enum: [
            "awaiting pickup",
            "undergoing pickup",
            "undergoing transfer",
            "available",
            "with deliverer",
            "returned",
            "delivered",
          ],
        },
        deliverer: {
          type: listDelivererSchema,
        },
        warehouse: {
          type: listWarehouseSchema,
        },
        order: {
          type: itemOrderSchema,
        },
        transfer: {
          type: itemTransferSchema,
        },
      },
    },
    events: {
      // select: false,
      type: [eventSchema],
      default: [],
    },
    expected_warehouse: {
      type: {
        _id: { type: String, required: true },
        city: { type: String, required: true },
      },
    },
    timestamps: {
      _id: false,
      created: {
        type: Date,
        default: Date.now,
      },
      entered: Date,
    },
    last_inventory_scan: {
      type: {
        timestamp: { type: Date, required: true },
        user: {
          type: {
            _id: { type: String, required: true },
            name: { type: String, required: true },
          },
        },
      },
    },
    api_version: { type: Number },
  },
  { minimize: false },
);
