import { model } from "mongoose";
import { clientSchema, IClient } from "../types/client";

const Client = model<IClient>("client", clientSchema);

export default Client;
