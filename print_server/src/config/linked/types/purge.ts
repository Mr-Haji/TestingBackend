import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import {
  DocumentClient,
  documentClientSchema,
  ListItem,
  listItemSchema,
  ListProduct,
  listProductSchema,
  ListWarehouse,
  listWarehouseSchema,
} from "./utils";

export const PURGE_API_VERSION = 1;

export interface IPurge {
  _id: string;
  client: DocumentClient;
  description: string;
  warehouse: ListWarehouse;
  products: ListProduct[];
  timestamps: {
    created: Date;
  };
  items: ListItem[];
  api_version: number;
}

export const purgeSchema = new Schema<IPurge>({
  _id: { type: String, default: () => genString("pu") },
  description: { type: String, default: "" },
  client: { type: documentClientSchema, required: true },
  warehouse: { type: listWarehouseSchema, required: true },
  products: { type: [listProductSchema], required: true },
  items: { type: [listItemSchema], required: true },
  timestamps: { _id: false, created: { type: Date, default: Date.now } },
  api_version: { type: Number },
});
