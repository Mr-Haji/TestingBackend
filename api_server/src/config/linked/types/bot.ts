import { Schema } from "mongoose";

export interface IBot {
  options: {};
}

export const botSchema = new Schema<IBot>({
  _id: false,
});
