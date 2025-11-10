import { Schema } from "mongoose";
import { ITenant } from "./tenant";

export interface ICommercial {
  options: {};
  tenant?: Pick<ITenant, "_id">;
}

export const commercialSchema = new Schema<ICommercial>({
  _id: false,
  tenant: { type: { _id: { type: String, required: true } } },
});
