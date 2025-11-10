import { model } from "mongoose";
import { apikeySchema, IApiKey } from "../types/apikey";

const ApiKey = model<IApiKey>("ApiKey", apikeySchema);

export default ApiKey;
