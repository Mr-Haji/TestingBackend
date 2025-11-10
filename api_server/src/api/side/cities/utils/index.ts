import ClientError from "@linked/errors/ClientError";
import City from "@models/City";
import Order from "@models/Order";
import Pickup from "@models/Pickup";
import Transfer from "@models/Transfer";
import User from "@models/User";
import Fees from "@models/Fees";
import { ClientSession, Document } from "mongoose";
import Warehouse from "@models/Warehouse";
import assert from "assert";
import { clearCached, getCached, setCache, setCacheExp } from "@config/utils/redis";
import { ICity, superCity } from "@defs/city";
import Item from "@models/Item";
import { IUser, userSchema } from "@defs/user";

export const ensureNameUnique = async (city_name: string) => {
  const exists = await City.exists({ name: new RegExp(city_name, "i") });
  if (!exists) return;
  throw new ClientError(`City ${city_name} already created`, `Ville ${city_name} déjà créée`);
};

export const ensureCityDeletable = async (city_name: string) => {
  throw new Error("Feature not ready");
};

export const ensureCityExists = async (city_name: string) => {
  const exists = await City.exists({ name: new RegExp(`^${city_name}$`, "i") });
  if (exists) return;
  throw new ClientError(`City ${city_name} not found`, `Ville ${city_name} introuvable`);
};

export const handleRemovedCities = async (names: string[], session: ClientSession) => {
  const activeOrder = await Order.findOne(
    // @ts-ignore
    { status: { $nin: ["fulfilled", "cancelled"] }, "target.city": { $in: names } },
    "target.city"
  ).lean(); //ignore draft but require checking city on senttodelivery
  if (activeOrder) {
    throw new ClientError(
      `Cannot remove city ${activeOrder.target.city} because of active order ${activeOrder._id}`,
      `Ville ${activeOrder.target.city} non supprimable car commande ${activeOrder._id} active`
    );
  }

  const activePickup = await Pickup.findOne(
    // @ts-ignore
    { status: { $nin: ["fulfilled", "cancelled"] }, "target.city": { $in: names } },
    "target.city"
  ).lean();
  if (activePickup) {
    throw new ClientError(`Cannot remove city ${activePickup.target!.city} because of active pickup ${activePickup._id}`);
  }

  const activeTransfer = await Transfer.findOne(
    {
      // @ts-ignore
      status: { $nin: ["fulfilled", "cancelled"] },
      $or: [{ to_city: { $in: names } }, { from_city: { $in: names } }],
    },
    "to_city from_city"
  ).lean();
  if (activeTransfer) {
    throw new ClientError(
      `Cannot remove city ${activeTransfer.to_city} or ${activeTransfer.from_city} because of active transfer ${activeTransfer._id}`
    );
  }

  const warehouses = await User.find({
    $or: [{ "warehouse.city": { $in: names } }, { "warehouse.working_cities": { $in: names } }],
  });
  for (const user of warehouses) {
    assert(!!user.warehouse);
    if (names.includes(user.warehouse.city)) {
      const city = names.find(name => name === user.warehouse!.city); // already asserted
      throw new ClientError(`Cannot delete ${city}, it is warehouse ${user.warehouse._id}'s main city.`);
    }
    user.warehouse.working_cities = user.warehouse.working_cities.filter(alt_city => !names.includes(alt_city));
    for (let type of ["order", "refusal", "pickup"] as Array<"order" | "refusal" | "pickup">) {
      user.warehouse.fees.warehouse[type].cities = user.warehouse.fees.warehouse[type].cities.filter(
        fee => !names.includes(fee.city)
      );
      user.warehouse.fees.deliverer[type].cities = user.warehouse.fees.deliverer[type].cities.filter(
        fee => !names.includes(fee.city)
      );
    }

    await user.save({ session });
  }

  // related fees
  const fees = await Fees.find({
    $or: [
      { "refusal.conditions.target_city": { $in: names } },
      { "transfer.conditions.from_city": { $in: names } },
      { "transfer.conditions.to_city": { $in: names } },
      { "warehousing.conditions.warehouse_city": { $in: names } },
      { "order.conditions.warehouse_city": { $in: names } },
      { "order.conditions.target_city": { $in: names } },
      { "pickup.conditions.warehouse_city": { $in: names } },
      { "pickup.conditions.target_city": { $in: names } },
    ],
  });

  for (const fee of fees) {
    fee.refusal.conditions = fee.refusal.conditions.filter(cond => !names.includes(cond.target_city));
    fee.transfer.conditions = fee.transfer.conditions.filter(
      cond => !names.includes(cond.from_city ?? "") && !names.includes(cond.to_city ?? "")
    );
    fee.warehousing.conditions = fee.warehousing.conditions.filter(cond => !names.includes(cond.warehouse_city ?? ""));
    fee.order.conditions = fee.order.conditions.filter(
      cond => !names.includes(cond.warehouse_city ?? "") && !names.includes(cond.target_city ?? "")
    );
    fee.pickup.conditions = fee.pickup.conditions.filter(
      cond => !names.includes(cond.warehouse_city ?? "") && !names.includes(cond.target_city ?? "")
    );
    await fee.save({ session });
  }
};

export const getCachedCities = async (): Promise<superCity[] | null> => {
  return await getCached("cached__cities");
};

export const setCachedCities = async (cities: superCity[]) => {
  // await setCacheExp("cached__cities", 1000 * 60 * 2, cities); // 2 minutes?
};

export const citiesToSuperCity = async (cities: ICity[]): Promise<superCity[]> => {
  const warehouses = (await User.find({ isMainUser: true, active: true, role: "warehouse" }).lean()).map(u => u.warehouse!);
  const items = await Item.find({
    // @ts-ignore
    status: { $in: ["available", "with deliverer"] },
    reserved_order: { $exists: false },
    reserved_transfer: { $exists: false },
  }).lean();
  const super_cities: superCity[] = [];

  for (const city of cities) {
    const warehouse = warehouses.find(warehouse => warehouse.city === city.name || warehouse.working_cities.includes(city.name));

    super_cities.push({
      ...city,
      hasItems: items.some(item => item.warehouse!._id === warehouse?._id),
      isMainCity: warehouse?.city === city.name,
      mainCity: warehouse?.city || city.name,
      canTransferOut: Boolean(warehouse?.main || warehouse?.options.transfer_out),
      canTransferIn: Boolean(warehouse?.main || warehouse?.options.transfer_in),
      canPickup: Boolean(warehouse?.main || warehouse?.options.pickups),
      canOrder: Boolean(warehouse?.main || warehouse?.options.orders),
      warehouseComment: warehouse?.city_metadata?.[city.name]?.description,
    });
  }
  return super_cities;
};

export const invalidateCities = async () => {
  await clearCached("cached__cities");
};
