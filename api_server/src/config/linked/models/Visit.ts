import { model } from "mongoose";
import { visitSchema, IVisit } from "../types/visit";

const Visit = model<IVisit>("visit", visitSchema);

export default Visit;
