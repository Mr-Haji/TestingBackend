import { cacheAllWarehouseData } from "./warehouse";

export async function cacheImportantData() {
  await cacheAllWarehouseData();
}
