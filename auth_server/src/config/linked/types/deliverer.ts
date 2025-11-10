import { Schema } from "mongoose";
import { ListWarehouse, listWarehouseSchema } from "./utils";
import { IWarehouse } from "./warehouse";

export interface IDeliverer {
  score: number;
  warehouse: ListWarehouse;
  options: {
    cities: string[];
    pickups: boolean;
    orders: boolean;
    purges?: boolean;
  };
}

export const delivererSchema = new Schema({
  _id: false,
  score: {
    type: Number,
    default: 0,
  },
  warehouse: {
    type: listWarehouseSchema,
    required: true,
  },
  options: {
    _id: false,
    cities: { type: [String], required: true, default: [] },
    pickups: { type: Boolean, default: true },
    orders: { type: Boolean, default: true },
    purges: { type: Boolean, default: false },
  },
});
