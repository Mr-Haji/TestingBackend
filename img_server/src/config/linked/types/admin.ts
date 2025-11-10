import { Schema } from "mongoose";

export interface IAdmin {
  options: {};
}

export const adminSchema = new Schema<IAdmin>({
  _id: false,
});
