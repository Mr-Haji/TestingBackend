import { Schema } from "mongoose";

export interface IPayman {
  options: {};
}

export const paymanSchema = new Schema<IPayman>({
  _id: false,
});
