import User from "@models/User";
import { getCached, setCache } from "../utils/redis";
import { IWarehouse } from "../linked/types/warehouse";

// type warehouseData = { _id: string; working_cities: string[]; main?: boolean };
type warehouseData = Pick<IWarehouse, "_id" | "name" | "working_cities" | "main" | "options" | "fees" | "city">;

function getWarehouseKey(warehouse_id: string) {
  return `__warehouse_data:${warehouse_id}`;
}

export async function cacheAllWarehouseData() {
  console.log("caching all warehouse data...");
  const users = await User.find(
    { role: "warehouse", isMainUser: true },
    "warehouse._id warehouse.working_cities warehouse.main warehouse.options warehouse.fees warehouse.name warehouse.city"
  ).lean();

  for (const user of users) {
    if (!user.warehouse) continue;
    const key = getWarehouseKey(user.warehouse._id);
    const data: warehouseData = {
      _id: user.warehouse._id,
      working_cities: user.warehouse.working_cities,
      main: user.warehouse.main,
      options: user.warehouse.options,
      fees: user.warehouse.fees,
      name: user.warehouse.name,
      city: user.warehouse.city,
    };
    await setCache(key, data);
  }
}

export async function cacheWarehouseData(data: warehouseData) {
  const key = getWarehouseKey(data._id);
  await setCache(key, data);
}

export async function getWarehouseData(_id: string) {
  const key = getWarehouseKey(_id);
  const cached_data = await getCached<warehouseData>(key);

  if (cached_data) return cached_data;

  const user = await User.findOne(
    { role: "warehouse", "warehouse._id": _id, isMainUser: true },
    "warehouse.working_cities warehouse.main warehouse.options warehouse.fees warehouse.name warehouse.city"
  ).lean();
  if (!user?.warehouse) return null;

  const data: warehouseData = {
    _id,
    working_cities: user.warehouse.working_cities,
    main: user.warehouse.main,
    options: user.warehouse.options,
    fees: user.warehouse.fees,
    name: user.warehouse.name,
    city: user.warehouse.city,
  };

  return data;
}
