import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";
import { reqUser } from "./request";

export type ISession = {
  _id: string;
  info: {
    device: string;
    ip: string;
  };
  user: reqUser;
  timestamps: {
    created: Date;
    accessed: Date;
    expires_at: Date;
  };
};
