import { model } from "mongoose";
import { citySchema, ICity } from "../types/city";

const City = model<ICity>("city", citySchema);

export default City;
