import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { ProductClient, productClientSchema } from "./utils";

export const PRODUCT_API_VERSION = 2;

export interface IProduct {
  _id: string;
  id_name: string;
  name: string;
  sku: string;
  price?: number;
  image?: string;
  client: ProductClient;
  deleted: boolean;
  timestamps: { created: Date };
  transfer_back?: boolean;
  api_version: number;
}

export const productSchema = new Schema<IProduct>({
  _id: { type: String, default: () => genString("pr") },
  id_name: {
    type: String,
    required: true,
    lowercase: true,
  },
  image: { type: String, default: () => null },
  sku: {
    type: String,
    unique: true,
  },
  name: {
    type: String,
    required: true,
  },
  client: {
    type: productClientSchema,
    required: true,
  },
  transfer_back: { type: Boolean, default: true },
  deleted: { type: Boolean, default: false },
  timestamps: {
    _id: false,
    created: { type: Date, default: Date.now },
  },
  api_version: { type: Number },
});
