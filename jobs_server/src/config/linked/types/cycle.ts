import { Document, Schema } from "mongoose";
import { genString } from "../utils";
import { IClient } from "./client";
import { IPayment, paymentSchema } from "./payment";
import { IUser } from "./user";
import { CycleClient, cycleClientSchema } from "./utils";
import { IWarehouse } from "./warehouse";
import { CycleTenant, cycleTenantSchema } from "./tenant";

export type ICycle = IBaseCycle & (DelivererToWarehouse | WarehouseToAdmin | AdminToClient | AdminToTenant);

export type IBaseCycle = {
  _id: string;
  total: number;
  pending: number;
  timeline: string[];
  bonus: number;
  payments: IPayment[];
  timestamps: { started: Date; sent?: Date; paid?: Date };
  ready?: boolean;
  payment_info?: string;
  api_version?: number;
};

type DelivererToWarehouse = {
  from: {
    account: "deliverer";
    deliverer: Pick<IUser & { role: "deliverer" }, "_id" | "deliverer">;
  };
  to: {
    account: "warehouse";
    warehouse: Pick<IWarehouse, "_id">;
  };
  status: "active" | "paid";
};

type WarehouseToAdmin = {
  from: {
    account: "warehouse";
    warehouse: Pick<IWarehouse, "_id">;
  };
  to: {
    account: "admin";
  };
  status: "active" | "sent" | "paid";
};

type AdminToClient = {
  ready?: boolean; // if minimum_payout reached
  from: {
    account: "admin";
  };
  to: {
    account: "client";
    client: CycleClient;
  };
  status: "active" | "paid";
};

type AdminToTenant = {
  from: {
    account: "admin";
  };
  to: {
    account: "tenant";
    client: CycleTenant;
  };
  status: "active" | "paid";
};

export const cycleSchema = new Schema<ICycle>({
  _id: { type: String, default: () => genString("cy") },
  status: { type: String, required: true, enum: ["active", "sent", "paid"] },
  total: { type: Number, default: 0, required: true },
  pending: { type: Number, default: 0, required: true },
  bonus: { type: Number, default: 0, required: true },
  timeline: { type: [String], default: [] },
  from: {
    _id: false,
    account: { type: String, required: true, enum: ["deliverer", "warehouse", "admin"] },
    warehouse: { required: false, type: { _id: { type: String, required: true } } },
    deliverer: { required: false, type: { _id: { type: String, required: true } } },
  },
  to: {
    _id: false,
    account: { type: String, required: true, enum: ["client", "warehouse", "admin", "tenant"] },
    warehouse: { required: false, type: { _id: { type: String, required: true } } },
    client: { required: false, type: cycleClientSchema },
    tenant: { required: false, type: cycleTenantSchema },
  },
  payments: {
    type: [paymentSchema],
    default: [],
    required: true,
  },
  ready: { type: Boolean, default: false },
  timestamps: {
    _id: false,
    started: { type: Date, default: Date.now },
    sent: Date,
    paid: Date,
  },
  payment_info: { type: String },
  api_version: { type: Number },
});

export type cycleType = "deliverer-to-warehouse" | "warehouse-to-admin" | "admin-to-client" | "admin-to-tenant";
