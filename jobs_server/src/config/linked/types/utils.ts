import { IProduct } from "./product";
import { Schema } from "mongoose";
import { IClient } from "./client";
import { IUser } from "./user";
import { IWarehouse } from "./warehouse";

export type ListProduct = {
  product: Pick<IProduct, "_id" | "name" | "image" | "refr">;
  quantity: number;
};

export const listProductSchema = new Schema<ListProduct>({
  _id: false,
  product: {
    type: {
      _id: { type: String, required: true },
      name: { type: String, required: true },
      image: { type: String },
      refr: { type: String },
    },
  },
  quantity: { type: Number, required: true },
});

export type ListItem = { _id: string; product: { _id: string } };

export const listItemSchema = new Schema<ListItem>({
  _id: { type: String, required: true },
  product: {
    type: {
      _id: { type: String, require: true },
    },
    required: true,
  },
});

export type ListTarget = {
  name: string;
  phone: string;
  city: string;
  address: string;
};

export const listTargetSchema = new Schema<ListTarget>({
  _id: false,
  name: { type: String, required: true },
  phone: { type: String, required: true },
  city: { type: String, required: true },
  address: { type: String, required: true },
});

export type CycleClient = Pick<IClient, "_id" | "brand" | "bank" | "pack"> & {
  user: Pick<IUser, "_id" | "name" | "phone">;
};

export const cycleClientSchema = new Schema<CycleClient>({
  _id: { type: String, required: true },
  brand: {
    type: {
      name: { type: String, required: true },
      image: String,
    },
    required: true,
  },
  pack: { type: String, required: true },
  bank: {
    type: {
      name: String,
      number: String,
      last_updated: Date,
      update_acknowledged: Boolean,
    },
    required: true,
  },
  user: {
    type: {
      _id: { type: String, required: true },
      name: { type: String, required: true },
      phone: { type: String, required: true },
    },
    required: true,
  },
});

export type DocumentClient = Pick<IClient, "_id" | "brand" | "pack" | "upsell" | "lock_items"> & {
  user: Pick<IUser, "_id" | "name" | "phone">;
  // assigned_commercial?: { _id: string };
  // assigned_followup?: { _id: string };
};

export const documentClientSchema = new Schema<DocumentClient>({
  _id: { type: String, required: true },
  brand: {
    type: {
      name: { type: String, required: true },
      image: String,
    },
    required: true,
  },
  pack: { type: String, required: true },
  user: {
    type: {
      _id: { type: String, required: true },
      name: { type: String, required: true },
      phone: { type: String, required: true },
    },
    required: true,
  },
  upsell: Boolean,
  lock_items: Boolean,
});

export type ItemClient = Pick<IClient, "_id">;

export const itemClientSchema = new Schema<ItemClient>({
  _id: { type: String, required: true },
});

export type ProductClient = Pick<IClient, "_id" | "brand">;

export const productClientSchema = new Schema<ItemClient>({
  _id: { type: String, required: true },
  brand: { _id: false, name: { type: String, required: true }, image: { type: String } },
});
// export type ListClient = Pick<IClient, "_id" | "brand" | "bank" | "options"> & {
//   user: Pick<IUser, "_id" | "name" | "phone">;
// };

// export const listClientSchema = new Schema<ListClient>({
//   _id: { type: String, required: true },
//   options: {
//     _id: false,
//     type: {
//       priority: { type: String, enum: ["cost", "speed"], required: true },
//       pack: { type: String },
//     },
//     required: true,
//   },
//   bank: {
//     _id: false,
//     type: {
//       number: String,
//       name: String,
//     },
//     required: true,
//   },
//   brand: {
//     _id: false,
//     type: {
//       name: {
//         type: String,
//         required: true,
//       },
//       image: String,
//     },
//     required: true,
//   },
//   user: {
//     _id: false,
//     type: {
//       _id: { type: String, required: true },
//       name: { type: String, required: true },
//       phone: { type: String, required: true },
//     },
//     required: true,
//   },
// });

// get rid of
export type ListDeliverer = {
  _id: string;
  name: string;
  phone: string;
  image?: string;
  deliverer: {
    options: {
      cities: string[];
      orders: boolean;
      pickups: boolean;
    };
  };
};

// get rid of
export const listDelivererSchema = new Schema<ListDeliverer>({
  _id: { type: String, required: true },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  deliverer: {
    _id: false,
    options: {
      _id: false,
      cities: { type: [String], required: true },
      orders: { type: Boolean, required: true },
      pickups: { type: Boolean, required: true },
    },
  },
  image: { type: String },
});

// get rid of
export type ListWarehouse = Pick<IWarehouse, "_id" | "city" | "working_cities" | "name" | "main" | "bank" | "options"> & {
  user: Pick<IUser, "_id" | "name" | "image" | "phone">;
};

// get rid of
export const listWarehouseSchema = new Schema<ListWarehouse>({
  _id: { type: String, required: true },
  city: { type: String, required: true },
  working_cities: { type: [String], required: true },
  name: { type: String, required: true },
  main: { type: Boolean, required: true },
  bank: {
    _id: false,
    type: {
      number: String,
      name: String,
    },
    required: true,
  },
  options: {
    _id: false,
    pickups: { type: Boolean, default: false },
    orders: { type: Boolean, default: true },
    returns: { type: Boolean, default: false },
    transfer_in: { type: Boolean, default: false },
    transfer_out: { type: Boolean, default: false },
  },
  user: {
    _id: false,
    type: {
      _id: { type: String, required: true },
      name: { type: String, required: true },
      phone: { type: String, required: true },
    },
    required: true,
  },
});

export type ListContainer = {
  _id: string;
  to_warehouse: ListWarehouse;
  from_warehouse: ListWarehouse;
};

export const listContainerSchema = new Schema<ListContainer>({
  _id: { type: String, required: true },
  to_warehouse: {
    _id: { type: String, required: true },
    city: { type: String, required: true },
  },
  from_warehouse: {
    _id: { type: String, required: true },
    city: { type: String, required: true },
  },
});

export type StickerSlot = string | null;

export type OrderSlot = { order_id: string; items?: string[] } | null;

// get rid of
export type MinimalWarehouse = Pick<IWarehouse, "_id" | "city" | "name">;

// get rid of
export const minimalWarehouseSchema = new Schema<MinimalWarehouse>({
  _id: { type: String, required: true },
  city: { type: String, required: true },
  name: { type: String, required: true },
});
