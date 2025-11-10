import { genString } from "@config/linked/utils";
import { Schema } from "mongoose";

export type IVisit = {
  _id: string;
  client_id: string;
  last_visit_ip: string;
  last_visit_device: string;
  visits: number;
};

export const visitSchema = new Schema<IVisit>({
  _id: { type: String, default: () => genString("vi") },
  client_id: { type: String, required: true },
  last_visit_ip: { type: String, required: true },
  last_visit_device: { type: String, required: true },
  visits: { type: Number, required: true },
});
