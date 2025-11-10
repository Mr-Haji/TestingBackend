import { model } from "mongoose";
import { tenantSchema, ITenant } from "../types/tenant";

const Tenant = model<ITenant>("tenant", tenantSchema);

export default Tenant;
