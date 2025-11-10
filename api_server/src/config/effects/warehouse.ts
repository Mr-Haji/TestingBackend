import { cacheWarehouseData } from "@config/cache/warehouse";
import { warehouseEditArgs } from "../linked/types/effects";

export async function handleWarehouseEdit({ warehouse_id, working_cities, main }: warehouseEditArgs) {
  // await cacheWarehouseData({ _id: warehouse_id, working_cities, main });
  console.log("ignored warehouse edit event");
}
