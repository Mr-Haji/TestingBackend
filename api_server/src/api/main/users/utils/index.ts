import ClientError from "@linked/errors/ClientError";
import { CLIENT_API_VERSION, IClient } from "@defs/client";
import { IUser } from "@defs/user";
import { IWarehouse } from "@defs/warehouse";
import Client from "@models/Client";
import Warehouse from "@models/Warehouse";
import Deliverer from "@models/Deliverer";
import User from "@models/User";
import { ensureCityExists } from "@modulesB/cities/utils";
import { IDeliverer } from "@defs/deliverer";
import { ClientSession, connection, FilterQuery } from "mongoose";
import { markOutdated } from "@modulesB/auth/utils/token";
import Product from "@models/Product";
import { dotify, getListWarehouse, getSideEffectsBot } from "@config/utils/misc";
import Item from "@models/Item";
import Transfer from "@models/Transfer";
import Order from "@models/Order";
import { editOrder } from "@modulesA/orders/services/editOrder";
import { editTransfer } from "@modulesA/transfers/services/editTransfer";
import { reqUser } from "@defs/request";
import Cycle from "@models/Cycle";
import Pickup from "@models/Pickup";
import Container from "../../../../config/linked/models/Container";
import { checkKeyExists, setCacheExp } from "../../../../config/utils/redis";
import { ITenant } from "@defs/tenant";
import Tenant from "@models/Tenant";

export const ensureEmailUnique = async (email: string) => {
  const exists = await User.exists({ email: new RegExp(email, "i") });
  if (!exists) return;
  // email already exists
  throw new ClientError("Email already exists", "email déjà existant");
};

export const ensurePhoneUnique = async (phone_number: string) => {
  const exists = await User.exists({ phone: new RegExp(phone_number) });
  if (!exists) return;
  // phone already exists;
  throw new ClientError("Phone number already exists", "numéro de téléphone déjà existant");
};
export const ensureBrandNameUnique = async (brand_name: string, except_client?: string) => {
  const allClients = await User.find(
    {
      role: "client",
      "client._id": { $ne: except_client },
    },
    "client.brand.name"
  ).lean();

  const duplicate = allClients.some(
    user => user.client?.brand?.name?.replace(/\s/g, "").toLowerCase() === brand_name.replace(/\s/g, "").toLowerCase()
  );
  if (!duplicate) return;
  // brand name not unique
  throw new ClientError(`Brand name ${brand_name} not unique`, `nom de boutique ${brand_name} non unique`);
};

export const ensureNoMainWarehouse = async () => {
  const exists = await User.exists({ role: "warehouse", "warehouse.main": true });
  if (!exists) return;
  throw new ClientError("There is already a main warehouse", "Il y a déjà un depot principal");
};

export const ensureNoOverlapWarehouse = async (city: string, exceptWarehouse?: string) => {
  const exists = await User.exists({
    $or: [{ "warehouse.city": city }, { "warehouse.working_cities": city }],
    "warehouse._id": { $ne: exceptWarehouse },
    main: { $eq: true },
    active: { $ne: false },
    deleted: { $ne: true },
  });
  if (!exists) return;
  throw new ClientError(`city ${city} is in main warehouse`, `ville ${city} utilisée dans dépot principal`);
};

export const verifyClient = async (_id: string) => {
  const client_user = await User.findOne({ role: "client", "client._id": _id }, "client").lean();
  if (client_user) return client_user.client!;
  // Client does not exist;
  throw new ClientError("Client not found", "Client introuvable");
};

export const verifyWarehouse = async (_id: string) => {
  const warehouse_user = await User.findOne({ role: "warehouse", "warehouse._id": _id }, "warehouse").lean();
  if (warehouse_user) return warehouse_user.warehouse!;
  // Warehouse does not exist;
  throw new ClientError("Warehouse not found", "Dépôt introuvable");
};

export const verifyOrCreateClient = async (client: { _id?: string; location?: IClient["location"] }): Promise<IClient> => {
  if (client._id) {
    return await verifyClient(client._id);
  }
  await ensureCityExists(client.location!.city);
  return new Client({
    brand: { name: " " },
    location: client.location,
    api_version: CLIENT_API_VERSION,
  });
};

export const verifyOrCreateWarehouse = async (warehouse: any): Promise<IWarehouse> => {
  if (warehouse._id) {
    return await verifyWarehouse(warehouse._id);
  }
  const cities_used: string[] = [];
  cities_used.push(warehouse.city, ...warehouse.working_cities);

  for (let [key, fees] of Object.entries((warehouse as IWarehouse).fees)) {
    if (key === "packaging") continue;
    for (let specific_fees of Object.values(fees)) {
      if (!specific_fees.cities) continue;
      for (let { city } of specific_fees.cities) {
        cities_used.push(city);
      }
    }
  }

  for (let city of new Set(cities_used)) {
    await ensureCityExists(city);
    await ensureNoOverlapWarehouse(city);
  }

  if (warehouse.main === true) await ensureNoMainWarehouse();

  if (warehouse.working_cities?.length < 1) {
    warehouse.working_cities = [warehouse.city];
  }

  return new Warehouse(warehouse);
};

export const verifyDelivererInfo = async (
  deliverer: Omit<IDeliverer, "warehouse"> & { warehouse: { _id: string } }
): Promise<IDeliverer> => {
  const cities_used: string[] = [];
  cities_used.push(...deliverer.options.cities);

  const warehouse = await getListWarehouse(deliverer.warehouse._id);

  for (let city of new Set(cities_used)) {
    await ensureCityExists(city);
    if (warehouse.working_cities.includes(city)) continue;
    throw new ClientError(
      `deliverer city ${city} not in scope of warehouse`,
      `ville de livraison ${city} non couverte par le dépôt`
    );
  }

  return new Deliverer({
    ...deliverer,
    warehouse,
  });
};

export const handleUserEdited = async (filter: FilterQuery<IUser>) => {
  const user = await User.findOne(filter, "_id").lean();
  if (user) return await markOutdated(user._id);
  // throw new Error(`User ${filter} not found`);
};

export const updateClientProducts = async (client_id: string, changes: any, session: ClientSession) => {
  const fmtChange: any = dotify({ client: changes });
  await Product.updateMany({ "client._id": client_id }, { $set: fmtChange }, { session });
};

export const updateWarehouseItems = async (warehouse_id: string, fields: any, session: ClientSession) => {
  const relevant_fields = Object.keys(fields).reduce((obj: any, key: string) => {
    if (["city", "working_cities"].includes(key)) {
      obj[key] = (fields as any)[key];
    }
    return obj;
  }, {});

  if (Object.keys(relevant_fields).length < 1) return;

  const fmtChange: any = dotify({ warehouse: relevant_fields });
  await Item.updateMany({ "warehouse._id": warehouse_id }, { $set: fmtChange }, { session });
};

export const handleWarehouseCityChange = async (
  old_cities: string[],
  new_cities: string[],
  warehouse_id: string,
  session: ClientSession
) => {
  for (const city of new_cities) {
    await ensureCityExists(city);
    await ensureNoOverlapWarehouse(city, warehouse_id);
  }

  const bot = await getSideEffectsBot();
  for (const city of old_cities) {
    const orders = await Order.find(
      { "target.city": city, reserved: true, $or: [{ "warehouse._id": warehouse_id }, { warehouse: { $exists: false } }] },
      ""
    ).lean();
    for (const { _id } of orders) {
      await editOrder(_id, { status: "draft" }, bot, session);
    }
    const transfers = await Transfer.find({ reserved: true, $or: [{ to_city: city }, { from_city: city }] }, "").lean();
    for (const { _id } of transfers) {
      const t = await editTransfer(_id, { status: "cancelled" }, bot, session, {
        event: "Warehouse City Move",
        related: `warehouse ${warehouse_id}`,
      });
      await t.save({ session });
    }
  }
};

export const updateRelatedDeliverers = async (warehouse_id: string, fields: any, session: ClientSession) => {
  const relevant_fields = Object.keys(fields).reduce((obj: any, key: string) => {
    if (["city", "working_cities", "options", "main"].includes(key)) {
      obj[key] = (fields as any)[key];
    }
    return obj;
  }, {});

  if (Object.keys(relevant_fields).length < 1) return;

  const fmtChange: any = dotify({ deliverer: { warehouse: relevant_fields } });
  await User.updateMany({ "deliverer.warehouse._id": warehouse_id }, { $set: fmtChange }, { session });
  await handleUserEdited({ "deliverer.warehouse._id": warehouse_id });
};

export const ensureBankNumberUnique = async (number: string, except_client?: string) => {
  const exists = await User.exists({
    active: true,
    role: "client",
    "client.bank.number": number,
    "client._id": { $ne: except_client },
  });
  if (!exists) return;
  throw new ClientError(`Bank number ${number} already exist`, `Numéro de banque ${number} déjà utilisé`);
};

export const ensureNoItemsInStock = async (client_id: string, field?: string) => {
  // @ts-ignore
  const exists = await Item.exists({ "client._id": client_id, status: { $nin: ["awaiting pickup", "returned", "delivered"] } });
  if (!exists) return;
  throw new ClientError(
    `cannot edit brand ${field} with items in stock`,
    `impossible de modifier boutique ${field} avec des articles en stock`
  );
};

export const markFieldChanged = async (client_id: string, field: string) => {
  await setCacheExp(`client:${field}:${client_id}`, 1000 * 60 * 15, {});
};

export const ensureNotChangedRecently = async (client_id: string, field: string, frenchField?: string) => {
  const exists = await checkKeyExists(`change:${field}:${client_id}`);
  if (!exists) return;
  throw new ClientError(`${field} recently, try again later`, ` ${frenchField || field} changé récemment, essayez plus tard`);
};

export const updateClientsDocuments = async (client_id: string, field: string, value: any) => {
  const collections = ["orders", "pickups", "transfers", "products"];
  const key = `client.${field}`;

  for (const collection of collections) {
    const res = await connection.db.collection(collection).updateMany({ "client._id": client_id }, { $set: { [key]: value } });
    console.log(res.result);
  }
};

export const canChangeBankData = (currentValue: string, user: reqUser) => {
  if (!currentValue) return true;
  if (user.role === "admin") return true; // || user.role === "commercial"
  return false;
  // throw new ClientError(
  //   `'${field_name}' cannot be edited, Contact your account manager`,
  //   `'${field_name}' ne peut pas être modifié, Contactez votre compte manager`
  // );
};

export const ensureAllProductsReturn = async (client_id: string, session: ClientSession) => {
  const { ok } = await Product.updateMany(
    { "client._id": client_id, transfer_back: false },
    { $set: { transfer_back: true } },
    { session }
  );
  if (!ok) throw new Error(`failed to change products back`);
};

export const updateCycleClientBank = async (client_id: string, bank: IClient["bank"], session: ClientSession) => {
  const { n, nModified, ok } = await Cycle.updateMany(
    { "to.client._id": client_id, status: "active" },
    { $set: { "to.client.bank": bank } },
    { session }
  );

  if (!ok) throw new Error(`failed to update cycles with new bank information n: ${n} nModified: ${nModified} ok: ${ok}`);
};

export const updateCycleWarehouseBank = async (warehouse_id: string, bank: IWarehouse["bank"], session: ClientSession) => {
  const { n, nModified, ok } = await Cycle.updateMany(
    { "from.warehouse._id": warehouse_id, status: "active" },
    { $set: { "from.warehouse.bank": bank } },
    { session }
  );

  if (!ok) throw new Error(`failed to update cycles with new bank information n: ${n} nModified: ${nModified} ok: ${ok}`);
};

export const updateDocumentsClientPack = async (client_id: string, pack: string, session: ClientSession) => {
  {
    const { n, nModified, ok } = await Order.updateMany(
      { "client._id": client_id, $nor: [{ status: "fulfilled" }, { status: "cancelled" }, { deleted: true }] },
      { $set: { "client.pack": pack } },
      { session }
    );
    if (!ok) throw new Error(`failed to update order client with new pack n: ${n} nModified: ${nModified} ok: ${ok}`);
  }
  {
    const { n, nModified, ok } = await Pickup.updateMany(
      { "client._id": client_id, $nor: [{ status: "fulfilled" }, { status: "cancelled" }, { deleted: true }] },
      { $set: { "client.pack": pack } },
      { session }
    );
    if (!ok) throw new Error(`failed to update pickup client with new pack n: ${n} nModified: ${nModified} ok: ${ok}`);
  }
  {
    const { n, nModified, ok } = await Transfer.updateMany(
      { "client._id": client_id, $nor: [{ status: "fulfilled" }, { status: "cancelled" }, { deleted: true }] },
      { $set: { "client.pack": pack } },
      { session }
    );
    if (!ok) throw new Error(`failed to update pickup client with new pack n: ${n} nModified: ${nModified} ok: ${ok}`);
  }
  {
    const { n, nModified, ok } = await Cycle.updateMany(
      { "to.client._id": client_id, status: "active" },
      { $set: { "to.client.pack": pack } },
      { session }
    );

    if (!ok) throw new Error(`failed to update cycles with new pack n: ${n} nModified: ${nModified} ok: ${ok}`);
  }
};

export const ensureClientExists = async (client_id: string) => {
  const exists = await User.exists({ role: "client", isMainUser: true, active: true, "client._id": client_id });
  if (!exists) throw new ClientError(`referrer client ${client_id} does not exist`);
};

export const ensureClientCanRefer = async (client_id: string) => {
  const user = await User.findOne({ role: "client", isMainUser: true, "client._id": client_id }, "client.referral active role");

  if (!user?.active) throw new ClientError(`client ${client_id} is not active`);

  if (user.role !== "client") throw new ClientError(`referrer client ${client_id} does not exist`);

  if (user.client.referral?.enabled) return;
  throw new ClientError(`referrer client.referral.enabled is ${user.client.referral?.enabled}`);
};

export const ensureWarehouseFree = async (warehouse_id: string, working_cities: string[]) => {
  // no nondelivered/cancelled/draft orders
  const order = await Order.findOne(
    // @ts-ignore
    { "target.city": { $in: working_cities }, status: { $nin: ["fulfilled", "cancelled", "draft"] }, deleted: { $ne: true } },
    "_id status"
  );
  if (order) throw new ClientError(`cannot deactivate. order ${order._id} is ${order.status}`);

  // transfer not cancelled/fulfilled
  const transfer = await Transfer.findOne(
    {
      $or: [{ to_city: { $nin: working_cities } }, { from_city: { $nin: working_cities } }],
      // @ts-ignore
      status: { $nin: ["fulfilled", "cancelled"] },
      deleted: { $ne: true },
    },
    "_id status"
  );
  if (transfer) throw new ClientError(`cannot deactivate. transfer ${transfer._id} is ${transfer.status}`);

  // pickup not cancelled/fulfilled
  const pickup = await Pickup.findOne(
    {
      $or: [{ "warehouse.city": warehouse_id }, { "target.city": { $in: working_cities } }],
      // @ts-ignore
      status: { $nin: ["fulfilled", "cancelled"] },
      deleted: { $ne: true },
    },
    "_id status"
  );
  if (pickup) throw new ClientError(`cannot deactivate. pickup ${pickup._id} is ${pickup.status}`);

  // container not discarded or resolved
  // @ts-ignore
  const container = await Container.findOne(
    {
      $or: [{ "to_warehouse._id": warehouse_id }, { "from_warehouse._id": warehouse_id }],
      status: { $nin: ["resolved", "discarded"] },
      deleted: { $ne: true },
    },
    "_id status"
  );
  if (container) throw new ClientError(`cannot deactivate. container ${container._id} is ${container.status}`);

  // item not returned/delivered
  const item = await Item.findOne(
    // @ts-ignore
    { "warehouse._id": warehouse_id, status: { $nin: ["returned", "delivered"] }, deleted: { $ne: true } },
    "_id status"
  );
  if (item) throw new ClientError(`cannot deactivate. item ${item._id} is ${item.status}`);
};

export const validateCommercialID = async (user_id: string): Promise<IClient["assigned_commercial"]> => {
  const commercial = await User.findOne({ _id: user_id, role: "commercial", active: true }, "name phone");
  if (commercial) return { _id: commercial._id, name: commercial.name, phone: commercial.phone };
  throw new ClientError(`Commercial ${user_id} not found`);
};

export const validateFollowupID = async (user_id: string): Promise<IClient["assigned_followup"]> => {
  const followup = await User.findOne({ _id: user_id, role: "followup", active: true }, "name phone");
  if (followup) return { _id: followup._id, name: followup.name, phone: followup.phone };
  throw new ClientError(`Followup ${user_id} not found`);
};

export const ensureNoMainUser = async (role: IUser["role"]) => {
  // @ts-ignore
  const exists = await User.exists({ role, isMainUser: true });
  if (!exists) return;
  throw new ClientError(`Main ${role} already exists`);
};

export const ensureUniqueDomain = async (domain: string) => {
  const exists = await User.exists({ role: "tenant", "tenant.domain": domain });
  if (!exists) return;
  throw new ClientError(`Tenant with domain '${domain}' already exists`);
};

export const validateNewTenant = async (data: Partial<ITenant> = {}) => {
  if (data.domain) await ensureUniqueDomain(data.domain);
  return new Tenant(data);
};

export async function validateWarehouseIntegration(integration: IWarehouse["integration"]) {
  // send api request to check if integration is valid
  return integration!;
}

export const validateCityMetadataEdits = (city_metadata: NonNullable<IWarehouse["city_metadata"]>, working_cities: string[]) => {
  const validatedChanges: NonNullable<IWarehouse["city_metadata"]> = {};
  const removedCities: string[] = [];
  for (const cityKey of Object.keys(city_metadata)) {
    if (Object.keys(city_metadata[cityKey]).length < 1) {
      removedCities.push(cityKey);
      continue;
    }
    if (!working_cities.includes(cityKey)) {
      throw new ClientError(`city ${cityKey} is not managed`, `ville ${cityKey} n'est pas gérée`);
    }

    validatedChanges[cityKey] = city_metadata[cityKey];
  }

  return { validatedChanges, removedCities };
};

export const ensureWarehoseExists = async (id: string) => {
  const exists = await User.exists({role: "warehouse", _id: id});
  if (exists) return true;
}