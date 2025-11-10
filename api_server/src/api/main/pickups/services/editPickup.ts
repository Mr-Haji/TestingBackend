import ClientError from "@linked/errors/ClientError";
import { computeProducts, createEvent, getCityWarehouseID, getListWarehouse } from "@config/utils/misc";
import { IItem } from "@defs/item";
import { reqUser } from "@defs/request";
import Pickup from "@models/Pickup";
import { ensureCityExists } from "@modulesB/cities/utils";
import { ClientSession } from "mongoose";
import {
  acceptPickupItems,
  addItemsToPickup,
  clearPickupDeliverer,
  clearPickupItems,
  createPickupItems,
  formatPickupProducts,
  markPickupItems,
  validatePackagingType,
  validatePickupCity,
  validatePickupDeliverer,
  validatePickupItemsCount,
} from "../utils";
import { createPickupPayments } from "../utils/payment";
import { validateEditPickup } from "../validation/edit";

export const editPickup = async (
  id: string,
  data: any,
  user: reqUser,
  session: ClientSession,
  internalData?: { event?: string; related?: string }
): Promise<any> => {
  let pickup = await Pickup.findOne({ _id: id }, "+previous_state");

  if (!pickup) {
    throw new ClientError("Pickup does not exist", "Ramassage introuvable");
  }

  // if (["fulfilled", "cancelled"].includes(pickup.status)) {
  //   throw new ClientError(`Cannot edit pickup that is ${pickup.status}`, `Impossible de modifier un ramassage ${pickup.status}`);
  // }

  const fields = await validateEditPickup(data, pickup.status, user.role);

  if (typeof fields.desired_date !== "undefined") {
    if (!fields.desired_date) {
      pickup.desired_date = undefined;
    } else {
      const eventTextFr= (fields.postponedBy=="client" ? "reporter par le client":"programme par le livreur");
      const eventTextEn= (fields.postponedBy=="client" ? "Postponed by client":"Postponed by deliverer");
      pickup.events!.push(createEvent(user, eventTextEn, eventTextFr));
      pickup.desired_date = fields.desired_date;
    }
  }

  if (fields.pinned === true) {
    const alreadyIncluded = pickup.pinners?.find(pinner => pinner.user_id === user._id);
    if (!alreadyIncluded) {
      pickup.pinners ??= [];
      pickup.pinners.push({ user_id: user._id, date: new Date() });
    }
  }
  if (fields.pinned === false) {
    pickup.pinners = pickup.pinners?.filter(pinner => pinner.user_id !== user._id);
  }

  if (fields.support_request) {
    const created_by = { _id: user._id, role: user.role, name: user.name };
    pickup.support_requests = pickup.support_requests || [];
    pickup.support_requests.push({ ...fields.support_request, created_by });
  }

  if (fields.items_count) {
    pickup.items_count = fields.items_count;
  }

  if (typeof fields.needs_packaging === "boolean") {
    pickup.needs_packaging = fields.needs_packaging;
    if (!fields.needs_packaging) {
      pickup.packaging_type = undefined;
    }
  }

  if (typeof fields.packaging_type === "string") {
    if (!fields.packaging_type) {
      pickup.packaging_type = undefined;
    } else {
      let warehouse_id: string;
      if (user.role === "warehouse") warehouse_id = user.warehouse._id;
      else warehouse_id = await getCityWarehouseID(pickup.target!.city);
      pickup.packaging_type = await validatePackagingType(fields.packaging_type, warehouse_id);
    }
  }

  if (Array.isArray(fields.tags)) {
    let currentTags = pickup.tags || [];
    // check removed tags
    for (const tag of pickup.tags || []) {
      if ((fields.tags! as unknown as string[]).includes(tag.color)) continue;
      // if not included in the new list get rid of it
      if (!["admin", "followup", "bot"].includes(user.role)) {
        throw new ClientError(`tag cannot be removed`);
      }
      currentTags = currentTags.filter(currentTag => currentTag.color !== tag.color);
    }

    // if not present in old list add it
    for (const tag of fields.tags! as unknown as string[]) {
      const isNew = !pickup.tags?.find(currentTag => currentTag.color === tag);
      if (!isNew) continue;
      currentTags.push({ color: tag, date: new Date() });
    }
    pickup.tags = currentTags;
  }

  if (typeof fields.deliverer_id === "string") {
    if (fields.deliverer_id === "" && pickup.deliverer) {
      await clearPickupDeliverer(pickup._id, pickup.deliverer._id, session);
      pickup.deliverer = undefined;
    }
    if (fields.deliverer_id !== "") {
      if (pickup.deliverer && pickup.deliverer._id !== fields.deliverer_id)
        await clearPickupDeliverer(pickup._id, pickup.deliverer._id, session);
      pickup.deliverer = await validatePickupDeliverer(fields.deliverer_id, pickup.target!.city);
    }
  }

  if (fields.target?.city) {
    pickup.previous_state!.target ??= {};
    pickup.previous_state!.target.city = pickup.target!.city;
    await ensureCityExists(fields.target.city);
    await validatePickupCity(fields.target.city);
    pickup.target!.city = fields.target.city;
  }

  if (fields.target?.name) {
    pickup.target!.name = fields.target.name;
  }

  if (fields.target?.phone) {
    pickup.target!.phone = fields.target.phone;
  }

  if (fields.status === "pending") {
    pickup.previous_state!.status = pickup.status;
    // pickup.previous_state.deliverer = pickup.deliverer;
    // await clearPickupDeliverer(pickup._id, pickup.deliverer?._id, session);
    // await clearPickupItems(pickup._id, user, session);
    // pickup.deliverer = undefined;
    pickup.products = undefined;
    pickup.items = undefined;
    pickup.status = "pending";
    pickup.events!.push(createEvent(user, "Pickup pending", "Ramassage en attente"));
  }

  if (fields.status === "in progress") {
    if (pickup.deliverer?._id !== user._id)
      throw new ClientError(`${user.role} cannot initiate pickup`, `${user.role} ne peut pas lancer le ramassage`);
    pickup.previous_state!.status = pickup.status;
    // pickup.previous_state.deliverer = pickup.deliverer;
    // pickup.deliverer = await getListDeliverer(user);
    pickup.status = "in progress";
    pickup.events!.push(createEvent(user, "Pickup in progress", "Ramassage en route"));
  }

  if (fields.status === "problem") {
    pickup.previous_state!.status = pickup.status;
    // pickup.previous_state.deliverer = pickup.deliverer;
    // await clearPickupDeliverer(pickup._id, pickup.deliverer?._id, session);
    await clearPickupItems(pickup._id, user, session);
    // pickup.deliverer = undefined;
    pickup.products = undefined;
    pickup.items = undefined;
    pickup.status = "problem";
    pickup.events!.push(createEvent(user, "Pickup interrupted", "Ramassage injoignable"));
  }

  if (fields.status === "fulfilling") {
    pickup.previous_state!.status = pickup.status;
    pickup.status = "fulfilling";
    if (fields.items) {
      if (pickup.items_count) {
        await validatePickupItemsCount(pickup.items_count, fields.items.length, fields.confirm_text);
      }
      const items = await markPickupItems(pickup._id, pickup.client._id, fields.items, user, session);
      pickup.products = computeProducts(items);
      pickup.items = items.map(item => ({
        _id: item._id,
        product: { _id: item.product._id },
      }));
    }
    pickup.events!.push(createEvent(user, "Pickup is being fulfilled", "Ramassage en cours"));
  }

  if (fields.status === "fulfilled") {
    if (user.role !== "warehouse")
      throw new ClientError(`${user.role} cannot fulfill pickup`, `${user.role} ne peut pas terminer le ramassage`);
    pickup.previous_state!.status = pickup.status;
    pickup.status = "fulfilled";

    let items: IItem[] = [];

    const list_warehouse = await getListWarehouse(user);

    if (fields.items) {
      items = await acceptPickupItems(pickup._id, pickup.client._id, fields.items, list_warehouse, pickup.items, user, session);
      pickup.products = computeProducts(items);

      if (pickup.items_count) {
        await validatePickupItemsCount(pickup.items_count, fields.items.length, fields.confirm_text);
      }
    } else {
      if (pickup.products?.length) {
        throw new ClientError(`Items needed, Products already defined`, `Articles nécessaires, Produits déjà définis`);
      }
      if (!fields.products?.length) {
        throw new ClientError(`Products required`, `Produits nécessaires`);
      }

      if (pickup.items_count) {
        await validatePickupItemsCount(
          pickup.items_count,
          fields.products.reduce((sum, prod) => sum + prod.quantity, 0),
          fields.confirm_text
        );
      }

      pickup.products = await formatPickupProducts(fields.products, pickup.client._id);
      items = await createPickupItems(pickup._id, pickup.client._id, fields.products, list_warehouse, user, session);
    }

    pickup.items = items.map(item => ({
      _id: item._id,
      product: { _id: item.product._id },
    }));

    pickup.warehouse = list_warehouse;
    await createPickupPayments(pickup, session);
    pickup.events!.push(createEvent(user, "Pickup fulfilled", "Ramassage terminé"));
  }

  if (fields.status === "cancelled") {
    pickup.previous_state!.status = pickup.status;
    pickup.previous_state!.deliverer = pickup.deliverer;
    await clearPickupDeliverer(pickup._id, pickup.deliverer?._id, session);
    await clearPickupItems(pickup._id, user, session);
    pickup.deliverer = undefined;
    pickup.products = undefined;
    pickup.items = undefined;
    pickup.status = "cancelled";
    pickup.events!.push(createEvent(user, "Pickup cancelled", "Ramassage annulé"));
  }

  if (pickup.status === "fulfilled" && fields.items) {
    await addItemsToPickup(fields.items, pickup, user, session);
  }

  if (internalData) return pickup;
  return await pickup.save({ session });
};
