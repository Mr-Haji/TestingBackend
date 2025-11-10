import { Schema, Document } from "mongoose";
import { genString } from "../utils";
import { adminSchema, IAdmin } from "./admin";
import { botSchema, IBot } from "./bot";
import { IClient, clientSchema } from "./client";
import { commercialSchema, ICommercial } from "./commercial";
import { delivererSchema, IDeliverer } from "./deliverer";
import { followupSchema, IFollowup } from "./followup";
import { IPayman, paymanSchema } from "./payman";
import { IWarehouse, warehouseSchema } from "./warehouse";
import { ITenant, tenantSchema } from "./tenant";
import { IEvent, eventSchema } from "./events";

export type IUser = IBaseUser & UserRole;

export interface IBaseUser {
  _id: string;
  name: string;
  email?: string;
  password: string;
  phone: string;
  image?: string;
  identity_verified: boolean;
  government_id?: string;
  government_image?: string;
  active: boolean;
  deleted: boolean;
  timestamps: { created: Date };
  client?: IClient;
  deliverer?: IDeliverer;
  warehouse?: IWarehouse;
  admin?: IAdmin;
  followup?: IFollowup;
  payman?: IPayman;
  bot?: IBot;
  commercial?: ICommercial;
  tenant?: ITenant;
  isMainUser?: boolean;
  team_options?: {
    orders?: boolean;
    pickups?: boolean;
    transfers?: boolean;
    cycles?: boolean;
    purges?: boolean;
  };
  events?: IEvent[];
  access_restrictions?: {
    pages?: string[];
    statuses?: Record<string, string[]>; // model => ["status"]
  };
  additionalPhone: string;
}

export type UserRole =
  | IClientUser
  | IDelivererUser
  | IWarehouseUser
  | IAdminUser
  | IFollowupUser
  | IPaymanUser
  | IBotUser
  | ICommercialUser
  | ITenantUser;

export type IClientUser = {
  role: "client";
  client: IClient;
  isMainUser: boolean;
  team_options?: {
    orders?: boolean;
    pickups?: boolean;
    transfers?: boolean;
    cycles?: boolean;
    purges?: boolean;
  };
};
type IWarehouseUser = { role: "warehouse"; warehouse: IWarehouse; isMainUser: boolean };
type IAdminUser = { role: "admin"; admin: IAdmin; isMainUser: boolean };
type IDelivererUser = { role: "deliverer"; deliverer: IDeliverer };
type IFollowupUser = { role: "followup"; followup: IFollowup; isMainUser: boolean };
type IPaymanUser = { role: "payman"; payman: IPayman; isMainUser: boolean };
type ICommercialUser = { role: "commercial"; commercial: ICommercial; isMainUser: boolean };
type IBotUser = { role: "bot"; bot: IBot };
type ITenantUser = { role: "tenant"; tenant: ITenant };

export const userSchema = new Schema<IUser>({
  _id: { type: String, default: () => genString("us") },
  role: {
    type: String,
    required: true,
    enum: ["client", "warehouse", "deliverer", "followup", "payman", "admin", "bot", "commercial", "tenant"],
  },
  isMainUser: Boolean,
  image: { type: String, default: () => null },
  client: { type: clientSchema },
  warehouse: { type: warehouseSchema },
  deliverer: { type: delivererSchema },
  admin: { type: adminSchema },
  followup: { type: followupSchema },
  payman: { type: paymanSchema },
  bot: { type: botSchema },
  commercial: { type: commercialSchema },
  tenant: { type: tenantSchema },
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    lowercase: true,
  },
  password: {
    type: String,
    select: false,
    required: true,
  },
  phone: {
    type: String,
    required: true,
    unique: true,
  },
  active: {
    type: Boolean,
    default: true,
  },
  identity_verified: { type: Boolean, default: false },
  deleted: { type: Boolean, default: false },
  government_id: { type: String },
  government_image: { type: String },
  events: {
    type: [eventSchema],
    select: false,
  },
  team_options: {
    _id: false,
    orders: Boolean,
    pickups: Boolean,
    transfers: Boolean,
    cycles: Boolean,
    purges: Boolean,
  },
  access_restrictions: {
    _id: false,
    pages: {
      type: [String],
    },
    statuses: {
      type: Map,
      of: [String],
    },
  },
  timestamps: {
    _id: false,
    created: {
      type: Date,
      default: Date.now,
    },
  },
  additionalPhone: {
    type: String,
  },
});
