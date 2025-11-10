import { model } from "mongoose";
import { warehouseSchema, IWarehouse } from "../types/warehouse";

const Warehouse = model<IWarehouse>("warehouse", warehouseSchema);

export default Warehouse;
