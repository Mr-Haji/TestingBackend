import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { IUser } from "./user";

export interface ITenant {
  _id: string;
  domain: string;
  title: string;
  bank?: {
    name: string;
    number: string;
  };
  styles: {
    brandLogo?: string;
    logoIcon?: string;
    favicon?: string;
    primaryColor?: string;
    secondaryColor?: string;
    primaryColorAlt?: string;
    secondaryColorAlt?: string;
    linkColor?: string;
    backgroundColor?: string;
  };
  tenant_rate: number;
  pack?: string;
}

export const tenantSchema = new Schema<ITenant>({
  _id: { type: String, default: () => genString("ten") },
  domain: { type: String, default: "" },
  title: { type: String, default: "" },
  bank: {
    _id: false,
    name: String,
    number: String,
  },
  styles: {
    type: {
      brandLogo: { type: String, default: "" },
      logoIcon: { type: String, default: "" },
      favicon: { type: String, default: "" },
      primaryColor: { type: String, default: "" },
      secondaryColor: { type: String, default: "" },
      primaryColorAlt: { type: String, default: "" },
      secondaryColorAlt: { type: String, default: "" },
      linkColor: { type: String, default: "" },
      backgroundColor: { type: String, default: "" },
    },
    default: () => ({
      brandLogo: "",
      logoIcon: "",
      favicon: "",
      primaryColor: "",
      secondaryColor: "",
      primaryColorAlt: "",
      secondaryColorAlt: "",
      linkColor: "",
      backgroundColor: "",
    }),
  },
  tenant_rate: { type: String, required: true },
  pack: { type: String },
});

export type CycleTenant = Pick<ITenant, "_id" | "domain" | "bank"> & {
  user: Pick<IUser, "_id" | "name" | "phone">;
};

export const cycleTenantSchema = new Schema<CycleTenant>({
  _id: { type: String, required: true },
  domain: { type: String, required: true },
  bank: {
    type: {
      name: String,
      number: String,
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
