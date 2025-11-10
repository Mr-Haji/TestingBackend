import { model } from "mongoose";
import { bannerSchema, IBanner } from "../types/banner";

const Banner = model<IBanner>("Banner", bannerSchema);

export default Banner;
