import PermissionError from "@linked/errors/PermissionError";
import { createEvent, getDocumentClient, getListWarehouse } from "@config/utils/misc";
import { reqUser } from "@defs/request";
import Message from "@models/Message";
import Transfer from "@models/Transfer";
import { ClientSession } from "mongoose";
import { validateTransferProducts, validateTransferFromTo, reserveTransferItems } from "../utils";
import { validateAddTransfer } from "../validation/add";
import { TRANSFER_API_VERSION } from "../../../../config/linked/types/transfer";
import { handleTrackedItems } from "@modulesA/orders/utils";

export const addTransfer = async (
  data: any,
  user: reqUser,
  session: ClientSession,
  internalData?: { order_id?: string; event?: string; related?: string; alreadyLockedItems?: boolean }
) => {
  if (!internalData && user.role === "client" && !user.client.pack?.startsWith("stockage")) {
    throw new PermissionError("Not permitted");
  }
  const fields = await validateAddTransfer(data, user.role);

  const { products, client } = await validateTransferProducts(fields.products, user);

  const transfer = new Transfer({
    from_city: "",
    to_city: "",
    products,
    client,
    created_by: user.role,
    status: "pending",
    reserved: true,
    api_version: TRANSFER_API_VERSION,
  });

  const { items, from_warehouse, to_warehouse, to_warehouse_lock_items } = await reserveTransferItems(
    transfer._id,
    {
      from_warehouse: user.role === "warehouse" ? user.warehouse?._id : fields.from_warehouse,
      to_warehouse: fields.to_warehouse,
      from_city: user.role === "warehouse" ? undefined : fields.from_city,
      to_city: fields.to_city,
    },
    fields.products,
    session,
    transfer.client.lock_items === true || internalData?.alreadyLockedItems ? internalData?.order_id : undefined
  );

  transfer.from_city = from_warehouse.city;
  transfer.from_warehouse = from_warehouse;

  transfer.to_city = to_warehouse.city;
  transfer.to_warehouse = to_warehouse;
  transfer.locked_items = to_warehouse_lock_items;

  if (internalData?.order_id) {
    transfer.order = { _id: internalData.order_id };
    await handleTrackedItems(
      items.map(it => it._id),
      internalData.order_id,
      session
    );
  }

  if (fields.comment) {
    const message = new Message({
      user: { _id: user._id, role: user.role, name: user.role, image: user.image },
      text: fields.comment,
      seen: [{ user: { _id: user._id }, date: new Date() }],
    });
    transfer.messages = [message];

    if (user.role === "client") {
      transfer.timestamps.last_client_message = new Date();
      transfer.timestamps.last_staff_message = new Date(Date.now() * 2);
    } else {
      transfer.timestamps.last_staff_message = new Date();
      transfer.timestamps.last_client_message = new Date(Date.now() * 2);
    }
  }

  transfer.events = [createEvent(user, "Transfer Created", "Transfer créé")];

  return await transfer.save({ session });
};
