import { useImage } from "@config/utils/image";
import { reqUser } from "@defs/request";
import User from "@models/User";
import { hashString } from "@modulesB/auth/utils/encryption";
import { ClientSession } from "mongoose";
import {
  ensureEmailUnique,
  ensurePhoneUnique,
  validateNewTenant,
  verifyDelivererInfo,
  verifyOrCreateClient,
  verifyOrCreateWarehouse,
} from "../utils";
import { validateAddUser } from "../validation/create";
import Tenant from "@models/Tenant";

export const addUser = async (data: any, reqUser: reqUser) => {
  const fields = await validateAddUser(data, reqUser.role);
  const specific_data: { [key: string]: any } = {};

  if (fields.email) await ensureEmailUnique(fields.email);
  await ensurePhoneUnique(fields.phone);

  if (fields.client) {
    specific_data["client"] = await verifyOrCreateClient(fields.client);
    if (!fields.client._id) specific_data["isMainUser"] = true;
  }

  if (fields.warehouse) {
    specific_data["warehouse"] = await verifyOrCreateWarehouse(fields.warehouse);
    if (!fields.warehouse._id) specific_data["isMainUser"] = true;
  }

  if (fields.deliverer) {
    let warehouse = reqUser.role === "warehouse" ? { _id: reqUser.warehouse._id } : { _id: fields.deliverer.warehouse!._id };

    specific_data["deliverer"] = await verifyDelivererInfo({
      ...fields.deliverer,
      warehouse,
    });
  }

  if (fields.role === "tenant") {
    specific_data["tenant"] = await validateNewTenant(fields.tenant);
  }

  if (fields.role === "followup") {
    specific_data["followup"] = { options: { cities: [],warehouses:[] } };
  }

  if (fields.role === "admin") {
    specific_data["admin"] = {};
  }

  if (fields.role === "payman") {
    specific_data["payman"] = {};
  }

  if (fields.role === "commercial") {
    specific_data["commercial"] = {};
  }

  if (fields.government_image) {
    specific_data["government_image"] = await useImage(fields.government_image, "gov", reqUser._id);
  }

  if (fields.image) {
    specific_data["image"] = await useImage(fields.image, "user", reqUser._id);
  }

  const user = await User.create({
    ...fields,
    password: await hashString(fields.password),
    ...specific_data,
  });

  return user;
};
