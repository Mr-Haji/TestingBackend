import ClientError from "@linked/errors/ClientError";
import { reqUser } from "@defs/request";
import Product from "@models/Product";
import { ClientSession } from "mongoose";
import { createItems } from "../utils";
import { addPickup } from "@modulesA/pickups/services/addPickup";
import { validateAddItem } from "../validation/add";
import PermissionError from "@linked/errors/PermissionError";
import { createEvent } from "@config/utils/misc";
import { IItem, ITEM_API_VERSION } from "@defs/item";

export const addItems = async (data: any, user: reqUser, session: ClientSession, internalData?: { locked_order_id?: string }) => {
  const fields = await validateAddItem(data, user.role);
  if (user.role === "warehouse") {
    if (!user.warehouse.main && !user.warehouse.options.pickups) {
      throw new PermissionError(`cannot add item`);
    }
  }
  const client = { _id: user.role === "client" ? user.client._id : fields.client_id! };

  let all_items: Array<IItem> = [];

  for (const { product_id, quantity } of fields.products) {
    const product = await Product.findOne({
      _id: product_id,
      deleted: { $ne: true },
    }).lean();

    if (!product) {
      // product does not exist
      throw new ClientError(`product ${product_id} not found`, `produit ${product_id} introuvable`);
    }

    if (product.client._id !== client._id) {
      throw new ClientError(`product ${product_id} not found`, `produit ${product_id} introuvable`);
    }

    const items = await createItems(
      {
        product: {
          _id: product._id,
          name: product.name,
          image: product.image,
          refr: product.refr,
        },
        client,
        events: [
          createEvent(
            user,
            "Item Created",
            "Article créé",
            internalData?.locked_order_id ? `order ${internalData.locked_order_id}` : undefined
          ),
        ],
        status: "awaiting pickup",
        api_version: ITEM_API_VERSION,
        locked_order: internalData?.locked_order_id ? { _id: internalData.locked_order_id } : undefined,
      },
      quantity,
      session
    );

    all_items.push(...items);
  }

  if (fields.pickup) {
    await addPickup({ client_id: client._id, items: all_items.map(it => it._id) }, user, session, true);
  }

  return all_items;
};
