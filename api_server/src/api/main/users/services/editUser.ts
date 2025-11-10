import ClientError from "@linked/errors/ClientError";
import { clearImage, useImage } from "@config/utils/image";
import { reqUser } from "@defs/request";
import User from "@models/User";
import { hashString } from "@modulesB/auth/utils/encryption";
import { ensureCityExists } from "@modulesB/cities/utils";
import { ClientSession } from "mongoose";
import {
  ensureAllProductsReturn,
  ensureBankNumberUnique,
  ensureBrandNameUnique,
  ensureNotChangedRecently,
  ensureClientCanRefer,
  ensureEmailUnique,
  ensureNoItemsInStock,
  ensureNoMainUser,
  ensureNoMainWarehouse,
  ensureNoOverlapWarehouse,
  ensurePhoneUnique,
  ensureWarehouseFree,
  handleUserEdited,
  handleWarehouseCityChange,
  updateClientProducts,
  updateCycleClientBank,
  updateCycleWarehouseBank,
  updateDocumentsClientPack,
  updateRelatedDeliverers,
  updateWarehouseItems,
  validateCommercialID,
  validateFollowupID,
  updateClientsDocuments,
  ensureUniqueDomain,
  validateWarehouseIntegration,
  canChangeBankData,
  validateCityMetadataEdits,
  ensureWarehoseExists,
} from "../utils";
import { validateEditUser } from "../validation/edit";
import { endUserSessions } from "@modulesB/auth/utils/session";
import assert from "assert";
import { IUser } from "../../../../config/linked/types/user";
import { pushAMQPQueue } from "../../../../config/utils/rabbitmq";
import { createEvent } from "../../../../config/utils/misc";
import { cacheWarehouseData } from "../../../../config/cache/warehouse";
import { DEFAULT_SMS_RATE } from "../../../../config/linked/constants";

export const editUser = async (
  id: string,
  data: any,
  reqUser: reqUser,
  session: ClientSession,
  internalData?: object,
): Promise<[IUser, Function]> => {
  const user = await User.findOne({ _id: id }, "+events");
  if (!user) {
    // user not found
    throw new ClientError("User not found", "Utilisateur introuvable");
  }

  const isSelf = user._id == reqUser._id;

  if (user.role === "admin" && reqUser.role === "admin" && !isSelf && !reqUser.isMainUser) {
    throw new ClientError("User cannot be edited", "L'utilisateur ne peut pas être modifié");
  }

  const fields = await validateEditUser(data, reqUser.role, user.role);
  const old_images = [];
  const editedFields: string[] = [];

  /* Regular User START */

  if (fields.name) {
    user.name = fields.name;
  }

  if (fields.email) {
    await ensureEmailUnique(fields.email);
    user.email = fields.email;
  }

  if (fields.phone) {
    await ensurePhoneUnique(fields.phone);
    user.phone = fields.phone;
  }

  if (fields.additionalPhone) {
    user.additionalPhone = fields.additionalPhone;
  }

  if (fields.password) {
    user.password = await hashString(fields.password);
    if (reqUser._id !== user._id) await endUserSessions([user._id]);
    editedFields.push(`password`);
  }

  if (fields.image) {
    if (user.image) {
      old_images.push({ img: user.image, use: "user" });
    }
    user.image = await useImage(fields.image, "user", reqUser._id);
  }

  if (fields.government_image) {
    if (user.government_image) {
      old_images.push({ img: user.government_image, use: "gov" });
    }
    user.government_image = await useImage(fields.government_image, "gov", reqUser._id);
  }

  if (fields.government_id && fields.government_id !== user.government_id) {
    user.government_id = fields.government_id;
    editedFields.push(`government_id`);
  }

  if (typeof fields.active === "boolean" && fields.active !== user.active) {
    user.active = fields.active;
    if (fields.active === false) {
      await endUserSessions([user._id]);
      if (user.role === "warehouse") {
        // multiple warehouses
        // await ensureWarehouseFree(user.warehouse._id, user.warehouse.working_cities);
      }
    }

    // when reactivating warehouse, ensure no overlaps
    if (fields.active === true) {
      if (user.role === "warehouse") {
        for (const city of [user.warehouse.city, ...user.warehouse.working_cities]) {
          await ensureCityExists(city);
          await ensureNoOverlapWarehouse(city, user.warehouse._id);
        }
      }
    }
    editedFields.push(`active`);
  }

  if (typeof fields.isMainUser === "boolean" && fields.isMainUser !== user.isMainUser) {
    user.isMainUser = fields.isMainUser;
    editedFields.push(`isMainUser`);
  }

  // ignore false
  if (fields.identity_verified === true && !user.identity_verified) {
    user.identity_verified = fields.identity_verified;
    editedFields.push(`identity_verified`);
  }
  /* Regular User END */

  /* Client User START */
  if (fields.client?.brand?.image) {
    await ensureNotChangedRecently(user.client!._id, "brand", "marque");
    await ensureNoItemsInStock(user.client!._id, "image");
    if (user.client!.brand.image) {
      old_images.push({ img: user.client!.brand.image, use: "brand" });
    }
    user.client!.brand.image = await useImage(fields.client.brand.image, "brand", reqUser._id, true);
    user.markModified("client.brand.image");
  }

  if (fields.client?.brand?.name) {
    await ensureNotChangedRecently(user.client!._id, "brand", "marque");
    await ensureNoItemsInStock(user.client!._id, "name");
    await ensureBrandNameUnique(fields.client.brand.name, user.client?._id);
    user.client!.brand.name = fields.client.brand.name;
    user.markModified("client.brand.name");
  }

  if (fields.client?.location?.city) {
    await ensureCityExists(fields.client.location.city);
    user.client!.location.city = fields.client.location.city;
    user.markModified("client.location.city");
  }

  if (fields.client?.location?.address) {
    user.client!.location.address = fields.client.location.address;
    user.markModified("client.location.address");
  }

  if (Array.isArray(fields.client?.tags)) {
    let currentTags = user.client!.tags || [];
    // check removed tags
    for (const tag of user.client!.tags || []) {
      if ((fields.client!.tags as unknown as string[]).includes(tag.color)) continue;
      // if not included in the new list get rid of it
      currentTags = currentTags.filter(currentTag => currentTag.color !== tag.color);
    }

    // if not present in old list add it
    for (const tag of fields.client!.tags as unknown as string[]) {
      const isNew = !user.client!.tags?.find(currentTag => currentTag.color === tag);
      if (!isNew) continue;
      currentTags.push({ color: tag, date: new Date() });
    }
    user.client!.tags = currentTags;
    user.markModified("client.tags");
  }

  if (fields.client?.bank) {
    let changed = false;

    if (fields.client.bank.name && fields.client.bank.name !== user.client!.bank.name) {
      const canChange = canChangeBankData(user.client!.bank.name, reqUser);
      if (canChange) {
        user.client!.bank.name = fields.client.bank.name;
        user.client!.bank.last_updated = new Date();
        user.client!.bank.update_acknowledged = false;
        user.markModified("client.bank.name");
        user.markModified("client.bank.last_updated");
        if (user.client!.pending_bank?.name) {
          user.client!.pending_bank.name = undefined;
          user.markModified("client.pending_bank.name");
        }
        changed = true;
      } else {
        user.client!.pending_bank ??= { name: "" };
        user.client!.pending_bank.name = fields.client.bank.name;
        user.markModified("client.pending_bank.name");
      }
    }

    if (fields.client.bank.number && fields.client.bank.number !== user.client!.bank.number) {
      const canChange = canChangeBankData(user.client!.bank.number, reqUser);
      if (canChange) {
        user.client!.bank.number = fields.client.bank.number;
        user.client!.bank.last_updated = new Date();
        user.client!.bank.update_acknowledged = false;
        user.markModified("client.bank.number");
        user.markModified("client.bank.last_updated");
        if (user.client!.pending_bank?.number) {
          user.client!.pending_bank.number = undefined;
          user.markModified("client.pending_bank.number");
        }
        changed = true;
      } else {
        user.client!.pending_bank ??= { number: "" };
        user.client!.pending_bank.number = fields.client.bank.number;
        user.markModified("client.pending_bank.number");
      }
    }

    if (fields.client.bank.minimum_payout && fields.client.bank.minimum_payout !== user.client!.bank.minimum_payout) {
      user.client!.bank.minimum_payout = fields.client.bank.minimum_payout;
      user.markModified("client.bank.minimum_payout");
      changed = true;
    }

    if (changed) {
      await updateCycleClientBank(user.client!._id, user.client!.bank, session);
    }
  }

  if (fields.client?.pack) {
    if (user.client!.pack !== fields.client.pack) {
      if (!fields.client.pack.startsWith("stockage")) {
        await ensureAllProductsReturn(user.client!._id, session);
      }
      await updateDocumentsClientPack(user.client!._id, fields.client.pack, session);
      user.client!.pack = fields.client.pack;
      editedFields.push(`client.pack`);
    }
  }

  if (typeof fields.client?.upsell === "boolean") {
    user.client!.upsell = fields.client.upsell;
    user.markModified("client.upsell");
  }

  if (typeof fields.client?.lock_items === "boolean" && fields.client.lock_items !== user.client!.lock_items) {
    editedFields.push(`client.lock_items`);
    user.client!.lock_items = fields.client.lock_items;
    user.markModified("client.lock_items");
  }

  if (typeof fields.client?.display_warehouse_deliverer_contact === "boolean" && fields.client?.display_warehouse_deliverer_contact !== user.client!.display_warehouse_deliverer_contact) {
    editedFields.push(`client.display_warehouse_deliverer_contact`);
    user.client!.display_warehouse_deliverer_contact = fields.client?.display_warehouse_deliverer_contact;
    user.markModified("client.display_warehouse_deliverer_contact");
  }

  if (typeof fields.client?.display_client_team_member_contact === "boolean" && fields.client?.display_client_team_member_contact !== user.client!.display_client_team_member_contact) {
    editedFields.push(`client.display_client_team_member_contact`);
    user.client!.display_client_team_member_contact = fields.client?.display_client_team_member_contact;
    user.markModified("client.display_client_team_member_contact");
  }

  if (typeof fields.client?.disable_connect_as_client_from_commercial === "boolean" && fields.client?.disable_connect_as_client_from_commercial !== user.client!.disable_connect_as_client_from_commercial) {
    editedFields.push(`client.disable_connect_as_client_from_commercial`);
    user.client!.disable_connect_as_client_from_commercial = fields.client?.disable_connect_as_client_from_commercial;
    user.markModified("client.disable_connect_as_client_from_commercial");
  }

  if (fields.client?.referral) {
    user.client!.referral = { ...user.client!.referral, ...fields.client.referral };
    user.markModified("client.referral");
  }

  if (fields.client?.sms) {
    if (fields.client.sms.enabled && !user.client!.sms?.enabled) {
      // is enabling sms without providing rate
      fields.client.sms.rate ??= DEFAULT_SMS_RATE;
    }
    user.client!.sms = { ...user.client!.sms, ...fields.client.sms };
    user.markModified("client.sms");
  }

  if (fields.client?.assigned_commercial) {
    // @ts-ignore
    if (reqUser.role !== "admin" && !reqUser.isMainUser) {
      throw new ClientError(`field 'assigned commercial' cannot be edited`);
    }

    if (fields.client.assigned_commercial._id === "") {
      // update existing documents? it would take too long
      user.client!.assigned_commercial = undefined;
    } else {
      user.client!.assigned_commercial = await validateCommercialID(fields.client.assigned_commercial._id);
      // update existing documents? it would take too long
    }

    user.markModified("client.assigned_commercial");
  }

  if (fields.client?.assigned_followup) {
    // @ts-ignore
    if (reqUser.role !== "admin" && !reqUser.isMainUser) {
      throw new ClientError(`field 'assigned followup' cannot be edited`);
    }

    if (fields.client.assigned_followup._id === "") {
      // update existing documents? it would take too long
      user.client!.assigned_followup = undefined;
    } else {
      user.client!.assigned_followup = await validateFollowupID(fields.client.assigned_followup._id);
      // update existing documents? it would take too long
    }
    user.markModified("client.assigned_followup");
  }

  if (typeof fields.client?.referrer_client?._id === "string") {
    if (user.client!._id === fields.client.referrer_client._id) {
      throw new ClientError("cannot set referrer to same client");
    }
    if (fields.client?.referrer_client?._id) {
      await ensureClientCanRefer(fields.client.referrer_client._id);
      user.client!.referrer_client = { _id: fields.client.referrer_client._id };
    }
    if (fields.client?.referrer_client?._id === "") {
      user.client!.referrer_client = undefined;
    }

    user.markModified("user.client.referrer_client");
  }
  /* Client User END */

  /* Warehouse User START */
  if (fields.warehouse?.name) {
    user.warehouse!.name = fields.warehouse.name;
  }

  if (fields.warehouse?.city && fields.warehouse?.city !== user.warehouse!.city) {
    // await handleWarehouseCityChange([user.warehouse!.city], [fields.warehouse.city], user.warehouse!._id, session);
    user.warehouse!.city = fields.warehouse.city;
    editedFields.push(`warehouse.city`);
  }

  if (fields.warehouse?.working_cities) {
    const oldC = [...user.warehouse!.working_cities];
    const newC = [...fields.warehouse?.working_cities];

    const addedCities = fields.warehouse.working_cities.filter(city => !oldC.includes(city));
    const removedCities = oldC.filter(city => !newC.includes(city));

    await handleWarehouseCityChange(removedCities, addedCities, user.warehouse!._id, session);
    user.warehouse!.working_cities = fields.warehouse.working_cities;
    user.markModified("warehouse.working_cities");
    editedFields.push(`warehouse.working_cities`);
  }

  if (fields.warehouse?.bank) {
    user.warehouse!.bank = { ...user.warehouse!.bank, ...fields.warehouse.bank };
    user.markModified("warehouse.bank");
    await updateCycleWarehouseBank(user.warehouse!._id, user.warehouse!.bank, session);
    editedFields.push(`warehouse.bank`);
  }

  if (typeof fields.warehouse?.main === "boolean" && fields.warehouse?.main !== user.warehouse!.main) {
    if (fields.warehouse.main) await ensureNoMainWarehouse();
    user.warehouse!.main = fields.warehouse.main;
    editedFields.push(`warehouse.main`);
  }

  if (fields.warehouse?.options) {
    user.warehouse!.options = { ...user.warehouse!.options, ...fields.warehouse.options };
    user.markModified("warehouse.options");
    editedFields.push(`warehouse.options`);
  }

  if (fields.warehouse?.dispatching) {
    user.warehouse!.dispatching = { ...user.warehouse!.dispatching, ...fields.warehouse.dispatching };
    user.markModified("warehouse.dispatching");
    editedFields.push(`warehouse.dispatching`);
  }

  if (fields.warehouse?.integration) {
    // @ts-ignore
    if (fields.warehouse.integration.system === "") {
      user.warehouse!.integration = undefined;
    } else {
      user.warehouse!.integration = await validateWarehouseIntegration(fields.warehouse.integration);
    }
    user.markModified("warehouse.integration");
    editedFields.push(`warehouse.integration`);
  }

  if (fields.warehouse?.city_metadata) {
    const { validatedChanges, removedCities } = validateCityMetadataEdits(
      fields.warehouse.city_metadata,
      user.warehouse!.working_cities,
    );

    //@ts-ignore
    // return [user];
    // @ts-ignore
    user.warehouse!.city_metadata = removedCities.reduce(
      (res, key) => {
        delete res[key];
        return res;
      },
      {
        ...user.warehouse!.city_metadata,
        ...validatedChanges,
      },
    );

    // @ts-ignore
    user.markModified("warehouse.city_metadata");
  }

  if (fields.warehouse?.fees?.warehouse?.order?._default) {
    user.warehouse!.fees.warehouse.order._default = fields.warehouse.fees.warehouse.order._default;
    user.markModified("warehouse.fees.warehouse.order._default");
  }

  if (fields.warehouse?.fees?.warehouse?.pickup?._default) {
    user.warehouse!.fees.warehouse.pickup._default = fields.warehouse.fees.warehouse.pickup._default;
    user.markModified("warehouse.fees.warehouse.pickup._default");
  }

  if (fields.warehouse?.fees?.warehouse?.refusal?._default) {
    user.warehouse!.fees.warehouse.refusal._default = fields.warehouse.fees.warehouse.refusal._default;
    user.markModified("warehouse.fees.warehouse.refusal._default");
  }

  if (fields.warehouse?.fees?.deliverer?.order?._default) {
    user.warehouse!.fees.deliverer.order._default = fields.warehouse.fees.deliverer.order._default;
    user.markModified("warehouse.fees.deliverer.order._default");
  }

  if (fields.warehouse?.fees?.deliverer?.pickup?._default) {
    user.warehouse!.fees.deliverer.pickup._default = fields.warehouse.fees.deliverer.pickup._default;
    user.markModified("warehouse.fees.deliverer.pickup._default");
  }

  if (fields.warehouse?.fees?.deliverer?.refusal?._default) {
    user.warehouse!.fees.deliverer.refusal._default = fields.warehouse.fees.deliverer.refusal._default;
    user.markModified("warehouse.fees.deliverer.refusal._default");
  }

  if (fields.warehouse?.fees?.warehouse?.order?.cities) {
    for (let { city } of fields.warehouse.fees.warehouse.order.cities) {
      await ensureCityExists(city);
    }
    user.warehouse!.fees.warehouse.order.cities = fields.warehouse.fees.warehouse.order.cities;
    user.markModified("warehouse.fees.warehouse.order.cities");
  }

  if (fields.warehouse?.fees?.warehouse?.pickup?.cities) {
    for (let { city } of fields.warehouse.fees.warehouse.pickup.cities) {
      await ensureCityExists(city);
    }
    user.warehouse!.fees.warehouse.pickup.cities = fields.warehouse.fees.warehouse.pickup.cities;
    user.markModified("warehouse.fees.warehouse.pickup.cities");
  }

  if (fields.warehouse?.fees?.warehouse?.refusal?.cities) {
    for (let { city } of fields.warehouse.fees.warehouse.refusal.cities) {
      await ensureCityExists(city);
    }
    user.warehouse!.fees.warehouse.refusal.cities = fields.warehouse.fees.warehouse.refusal.cities;
    user.markModified("warehouse.fees.warehouse.refusal.cities");
  }

  if (fields.warehouse?.fees?.deliverer?.order?.cities) {
    for (let { city } of fields.warehouse.fees.deliverer.order.cities) {
      await ensureCityExists(city);
    }
    user.warehouse!.fees.deliverer.order.cities = fields.warehouse.fees.deliverer.order.cities;
    user.markModified("warehouse.fees.deliverer.order.cities");
  }

  if (fields.warehouse?.fees?.deliverer?.pickup?.cities) {
    for (let { city } of fields.warehouse.fees.deliverer.pickup.cities) {
      await ensureCityExists(city);
    }
    user.warehouse!.fees.deliverer.pickup.cities = fields.warehouse.fees.deliverer.pickup.cities;
    user.markModified("warehouse.fees.deliverer.pickup.cities");
  }

  if (fields.warehouse?.fees?.deliverer?.refusal?.cities) {
    for (let { city } of fields.warehouse.fees.deliverer.refusal.cities) {
      await ensureCityExists(city);
    }
    user.warehouse!.fees.deliverer.refusal.cities = fields.warehouse.fees.deliverer.refusal.cities;
    user.markModified("warehouse.fees.deliverer.refusal.cities");
  }

  if (fields.warehouse?.fees?.warehouse?.packaging?._default) {
    user.warehouse!.fees.warehouse.packaging._default = fields.warehouse.fees.warehouse.packaging._default;
    user.markModified("warehouse.fees.warehouse.packaging._default");
  }

  if (fields.warehouse?.fees?.warehouse?.packaging?.conditions) {
    user.warehouse!.fees.warehouse.packaging.conditions = fields.warehouse.fees.warehouse.packaging.conditions;
    user.markModified("warehouse.fees.deliverer.packaging.conditions");
  }

  if (fields.warehouse?.options) {
    user.warehouse!.options = { ...user.warehouse!.options, ...fields.warehouse.options };

    // Check if the warehouse exists
    if (fields.warehouse.options.warehouses) {
      for (const id of fields.warehouse.options.warehouses) {
        const warehouseExists = await ensureWarehoseExists(id);

        if (!warehouseExists) {
          throw new ClientError(`Warehouse with id ${id} does not exist`);
        }
      }
    }

    user.markModified("warehouse.options");
  }

  /* Warehouse User END */

  /* Deliverer User START */

  if (fields.deliverer?.options) {
    user.deliverer!.options = { ...user.deliverer!.options, ...fields.deliverer.options };
    user.markModified("deliverer.options");
  }
  /* Deliverer User END */

  /* Followup User START */

  if (fields.followup?.options) {
    user.followup!.options = { ...user.followup!.options, ...fields.followup.options };

    // Check if the warehouse exists
    if (fields.followup.options.warehouses) {
      for (const id of fields.followup.options.warehouses) {
        const warehouseExists = await ensureWarehoseExists(id);

        if (!warehouseExists) {
          throw new ClientError(`Warehouse with id ${id} does not exist`);
        }
      }
    }

    user.markModified("followup.options");
  }

  /* Followup User END */

  /* Tenant user START */
  if (fields.tenant?.domain) {
    await ensureUniqueDomain(fields.tenant.domain);
    user.tenant!.domain = fields.tenant.domain;
  }

  if (fields.tenant?.title) {
    user.tenant!.title = fields.tenant.title;
  }

  if (fields.tenant?.tenant_rate) {
    user.tenant!.tenant_rate = fields.tenant.tenant_rate;
  }

  if (fields.tenant?.pack) {
    user.tenant!.pack = fields.tenant.pack;
  }

  if (fields.tenant?.styles) {
    user.tenant!.styles = { ...user.tenant!.styles, ...fields.tenant.styles };
  }

  if (fields.tenant?.bank) {
    user.tenant!.bank = { ...user.tenant!.bank, ...fields.tenant.bank };
    editedFields.push(`tenant.bank`);
  }
  /* Tenant user END */

  if (fields.access_restrictions) {
    user.access_restrictions = { ...user.access_restrictions, ...fields.access_restrictions };
    editedFields.push(`access_restrictions`);
  }

  if (editedFields.length > 0) {
    user.events ??= [];
    user.events.push(
      createEvent(reqUser, `User edited (${editedFields.join(", ")})`, `Utilisateur modifié (${editedFields.join(", ")})`),
    );
    user.markModified("events");
  }

  await user.save({ session, validateBeforeSave: false });
  await handleUserEdited({ _id: user._id });

  for (const { img, use } of old_images) {
    await clearImage(img);
  }

  if (fields.client && !internalData) {
    const peers = await User.find(
      {
        _id: { $ne: user._id },
        "client._id": user.client!._id,
      },
      "_id",
    ).lean();

    for (const peer of peers) {
      await editUser(peer._id, { client: fields.client }, reqUser, session, {});
    }

    if (fields.client.brand) {
      await updateClientsDocuments(user.client!._id, "brand", user.client!.brand);
    }
  }

  if (fields.warehouse && !internalData) {
    const peers = await User.find(
      {
        _id: { $ne: user._id },
        "warehouse._id": user.warehouse!._id,
      },
      "_id",
    ).lean();

    for (const peer of peers) {
      if (fields.warehouse.options && fields.warehouse.options.warehouses) {
        delete fields.warehouse.options.warehouses;
      }
      await editUser(peer._id, { warehouse: fields.warehouse }, reqUser, session, {});
    }
    await updateWarehouseItems(user.warehouse!._id, fields.warehouse, session);
    await updateRelatedDeliverers(user.warehouse!._id, fields.warehouse, session);
  }

  return [
    // @ts-ignore
    user.toObject(),
    function() {
      if (internalData) return;
      if (!fields.warehouse || !user.warehouse) return;

      cacheWarehouseData({
        _id: user.warehouse._id,
        working_cities: user.warehouse.working_cities,
        main: user.warehouse.main,
        name: user.warehouse.name,
        city: user.warehouse.city,
        options: user.warehouse.options,
        fees: user.warehouse.fees,
      });
    },
  ];
};
