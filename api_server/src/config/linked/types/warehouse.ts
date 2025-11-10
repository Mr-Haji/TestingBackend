import { Schema } from "mongoose";
import { genString } from "../utils";

type SystemElogIntegration = { system: "elog"; apiKey: string; lastSynced?: Date };

export interface IWarehouse {
  _id: string;
  name: string;
  city: string;
  working_cities: string[];
  city_metadata?: { [city: string]: { description?: string } };
  bank: {
    number: string;
    name: string;
  };
  fees: {
    warehouse: IWarehouseFees;
    deliverer: Omit<IWarehouseFees, "packaging">;
  };
  options: {
    pickups: boolean;
    orders: boolean;
    returns: boolean;
    transfer_in: boolean;
    transfer_out: boolean;
    lock_items: boolean;
    display_warehouse_deliverer_contact?: boolean;
    display_client_team_member_contact?: boolean;
    warehouses?: string[];
  };
  main: boolean;
  active: boolean; // remove?
  // main_user: Pick<IUser & { role: "warehouse" }, "_id" | "name">;
  timestamps: { created: Date };
  dispatching?: {
    active: boolean;
  };
  integration?: SystemElogIntegration;
}

interface IWarehouseFees {
  order: {
    _default: number;
    cities: { _id: string; city: string; fee: number }[];
  };
  pickup: {
    _default: number;
    cities: { _id: string; city: string; fee: number }[];
  };
  refusal: {
    _default: number;
    cities: { _id: string; city: string; fee: number }[];
  };
  packaging: {
    _default: number;
    conditions: { _id: string; type: string; fee: number }[];
  };
}

const fee = {
  _id: false,
  _default: { type: Number, required: true, default: 0 },
  cities: {
    _id: { type: String, default: () => genString("wcf") },
    required: false,
    type: [
      {
        city: { type: String, required: true },
        fee: { type: Number, required: true },
      },
    ],
  },
};

const packagingFee = {
  _id: false,
  _default: { type: Number, required: true, default: 0 },
  conditions: {
    _id: { type: String, default: () => genString("wpf") },
    required: false,
    type: [
      {
        type: { type: String, required: true },
        fee: { type: Number, required: true },
      },
    ],
  },
};

export const warehouseSchema = new Schema<IWarehouse>({
  _id: { type: String, default: () => genString("wa") },
  name: { type: String, required: true },
  city: { type: String, required: true },
  working_cities: { type: [String], default: [] },
  city_metadata: { type: Schema.Types.Mixed },
  main: { type: Boolean, default: false },
  deleted: { type: Boolean, default: false },
  options: {
    _id: false,
    pickups: { type: Boolean, default: false },
    orders: { type: Boolean, default: true },
    returns: { type: Boolean, default: false },
    transfer_in: { type: Boolean, default: false },
    transfer_out: { type: Boolean, default: false },
    lock_items: { type: Boolean, default: false },
    display_warehouse_deliverer_contact: { type: Boolean, default: true },
    display_client_team_member_contact: { type: Boolean, default: true },
    warehouses: { type: [String], default: [], required: true },
  },
  dispatching: {
    _id: false,
    active: { type: Boolean, default: true },
  },
  fees: {
    warehouse: {
      order: fee,
      pickup: fee,
      refusal: fee,
      packaging: packagingFee,
    },
    deliverer: { order: fee, pickup: fee, refusal: fee },
  },
  bank: {
    _id: false,
    type: {
      number: String,
      name: String,
    },
    required: true,
  },
  timestamps: { _id: false, created: { type: Date, default: Date.now } },
  active: { type: Boolean, default: true },
  integration: {
    _id: false,
    type: {
      system: { type: String, required: true },
      apiKey: { type: String, required: true },
      lastSynced: { type: Date },
    },
    required: false,
  },
});
