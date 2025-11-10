import { Schema } from "mongoose";
import { ListWarehouse, listWarehouseSchema } from "./utils";
import { IWarehouse } from "./warehouse";

export interface IDeliverer {
  status: "available" | "unavailable" | "performing delivery" | "performing pickup";
  score: number;
  warehouse: ListWarehouse;
  options: {
    cities: string[];
    pickups: boolean;
    orders: boolean;
  };
}

export const delivererSchema = new Schema({
  _id: false,
  status: {
    type: String,
    require: true,
    enum: ["available", "unavailable", "performing delivery", "performing pickup"],
  },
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
  },
});
