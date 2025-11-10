import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";

export interface ICity {
  _id: string;
  name: string;
}

export interface superCity extends ICity {
  hasItems: boolean;
  isMainCity: boolean;
  mainCity: string;
  canTransferOut: boolean;
  canTransferIn: boolean;
  canPickup: boolean;
  canOrder: boolean;
  warehouseComment?: string;
}

export const citySchema = new Schema<ICity>({
  _id: { type: String, default: () => genString("ci") },
  name: {
    type: String,
    unique: true,
    lowercase: true,
    required: true,
  },
});
