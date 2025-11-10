import { NextFunction, Request, Response } from "express";
import { ClientSession, FilterQuery, QueryOptions } from "mongoose";
import { Socket } from "socket.io";
import { IAdmin } from "./admin";
import { IClient } from "./client";
import { ICommercial } from "./commercial";
import { IDeliverer } from "./deliverer";
import { IFollowup } from "./followup";
import { IPayman } from "./payman";
import { IUser, UserRole } from "./user";
import { IWarehouse } from "./warehouse";
import { ITenant } from "./tenant";

export interface xRequest extends Request {
  purpose?: string;
  user?: reqUser;
  lang?: string;
  session?: ClientSession;
  qOptions?: QueryOptions;
  qFilter?: FilterQuery<any>;
  tenant?: reqTenant;
}

export type reqUser = UserRole & {
  _id: string;
  name: string;
  email?: string;
  phone: string;
  image?: string;
  identity_verified?: boolean;
  client?: IClient;
  deliverer?: IDeliverer;
  warehouse?: Omit<IWarehouse, "fees">;
  admin?: IAdmin;
  followup?: IFollowup;
  payman?: IPayman;
  tenant?: ITenant;
  commercial?: ICommercial;
  access_restrictions?: IUser["access_restrictions"];
  additionalPhone: string;
};

export interface reqToken {
  user: reqUser;
  details: {
    ip: string;
    device: string;
  };
}

export interface reqTenant {
  _id: string;
  domain: string;
  pack?: string;
}

export interface xSocket extends Socket {
  request: Socket["request"] & { user?: reqUser };
}

export type handler = (req: xRequest, res: Response, next: NextFunction) => any | Promise<any>;
