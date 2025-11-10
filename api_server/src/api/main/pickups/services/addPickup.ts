import ClientError from "@linked/errors/ClientError";
import { computeProducts, createEvent, getDocumentClient, getListWarehouse } from "@config/utils/misc";
import { IPickup, PICKUP_API_VERSION } from "@defs/pickup";
import { reqUser } from "@defs/request";
import Message from "@models/Message";
import Pickup from "@models/Pickup";
import { ensureCityExists } from "@modulesB/cities/utils";
import { ClientSession } from "mongoose";
import { handlePickupItems, validatePackagingType, validatePickupCity } from "../utils";
import { validateAddPickup } from "../validation/create";
import { createPickupPayments } from "../utils/payment";
import { notifyUser } from "@modulesB/notifications/utils";

// watch out for user in internal request; => role dependant
export const addPickup = async (data: any, user: reqUser, session: ClientSession, internal?: boolean) => {
  // if (user.role === "client" && !user.identity_verified) {
  //   throw new ClientError("user not verified", "user_not_verified");
  // }
  const fields = await validateAddPickup(data, user.role);
  const { type, status, client } = await (async (): Promise<Pick<IPickup, "type" | "status" | "client">> => {
    if (user.role === "client") {
      return {
        type: "paid",
        status: "pending",
        client: await getDocumentClient(user),
      };
    }
    return {
      type: "free",
      status: "fulfilled",
      client: await getDocumentClient(fields.client_id),
    };
  })();

  const pickup = new Pickup({ type, status, client, desired_date: fields.desired_date, api_version: PICKUP_API_VERSION });

  if (type === "free") {
    if (user.role !== "warehouse") {
      throw new ClientError(`${user.role} not allowed to create pickup`, `${user.role} n'est pas autorisé à créer un ramassage`);
    }
    const list_warehouse = await getListWarehouse(user);
    const items = await handlePickupItems(
      fields.items,
      fields.client_id!,
      { _id: pickup._id },
      list_warehouse,
      user,
      session,
      internal
    );
    pickup.products = computeProducts(items);
    pickup.items = items.map(item => ({
      _id: item._id,
      product: { _id: item.product._id },
    }));
    pickup.warehouse = list_warehouse;
    pickup.events = [createEvent(user, "Pickup Created", "Ramassage créé")];
    pickup.timestamps.fulfilled = new Date();
    if (fields.needs_packaging) {
      pickup.needs_packaging = true;
      pickup.packaging_type = await validatePackagingType(fields.packaging_type, user.warehouse!._id);
    }
  }

  if (type === "paid") {
    await ensureCityExists(fields.target.city);
    await validatePickupCity(fields.target.city); // both shouldnt be required
    pickup.target = fields.target;
    pickup.events = [createEvent(user, "Pickup Requested", "Ramassage demandé")];
    pickup.items_count = fields.items_count;
    pickup.needs_packaging = fields.needs_packaging;
  }

  if (fields.comment) {
    const message = new Message({
      user: { _id: user._id, role: user.role, name: user.role, image: user.image },
      text: fields.comment,
      seen: [{ user: { _id: user._id }, date: new Date() }],
    });
    pickup.messages = [message];

    if (user.role === "client") {
      pickup.timestamps.last_client_message = new Date();
      pickup.timestamps.last_staff_message = new Date(Date.now() * 2);
    } else {
      pickup.timestamps.last_staff_message = new Date();
      pickup.timestamps.last_client_message = new Date(Date.now() * 2);
    }
  }

  await pickup.save({ session });

  if (pickup.type === "free") await createPickupPayments(pickup, session);
  else {
    notifyUser(
      { role: "warehouse", isMainUser: true, "warehouse.working_cities": pickup.target.city },
      { en: `Pickup ${pickup._id} Created`, fr: `Rammassage ${pickup._id} Cree`, type: "event", link: `pickups ${pickup._id}` }
    )
      .then(() => console.log(`Sent a Pickup fulfilled notification`))
      .catch(err => {
        console.log(err);
        console.log(`Failed to send pickup fulfilled notification`);
      });
  }
  return pickup;
};
