import ClientError from "@linked/errors/ClientError";
import { createEvent } from "@config/utils/misc";
import { IEvent } from "@defs/events";
import { reqUser } from "@defs/request";
import { IUser } from "@defs/user";
import Item from "@models/Item";
import Transfer from "@models/Transfer";
import { editOrder } from "@modulesA/orders/services/editOrder";
import { ClientSession } from "mongoose";
import {
  validateTransferItems,
  releaseTransferItems,
  getCurrentContainer,
  unreserveTransferItems,
  ensureContainerNotSent,
  addTransferToContainer,
  removeTransferFromContainer,
  handleStuckItems,
} from "../utils";
import { createTransferPayments } from "../utils/payment";
import { validateEditTransfer } from "../validation/edit";
import Joi from "joi";

export const editTransfer = async (
  id: string,
  data: any,
  user: reqUser,
  session: ClientSession,
  internalData?: { event: string; related?: IEvent["related"] }
) => {
  const transfer = await Transfer.findOne({ _id: id });
  if (!transfer) {
    throw new ClientError(`transfer ${id} not found`, `transfert ${id} introuvable`);
  }

  // if (transfer.status === "cancelled") {
  //   throw new ClientError(`transfer has been cancelled`, `transfert a été annulé`);
  // }

  const postSaveFunctions: Array<() => Promise<void>> = [];
  const fields = await validateEditTransfer(data, transfer.status, user.role);

  if (fields.pinned === true) {
    const alreadyIncluded = transfer.pinners?.find(pinner => pinner.user_id === user._id);
    if (!alreadyIncluded) {
      transfer.pinners ??= [];
      transfer.pinners.push({ user_id: user._id, date: new Date() });
    }
  }
  if (fields.pinned === false) {
    transfer.pinners = transfer.pinners?.filter(pinner => pinner.user_id !== user._id);
  }

  if (Array.isArray(fields.tags)) {
    let currentTags = transfer.tags || [];
    // check removed tags
    for (const tag of transfer.tags || []) {
      if ((fields.tags! as unknown as string[]).includes(tag.color)) continue;
      // if not included in the new list get rid of it
      if (!["admin", "followup", "bot"].includes(user.role)) {
        throw new ClientError(`tag cannot be removed`);
      }
      currentTags = currentTags.filter(currentTag => currentTag.color !== tag.color);
    }

    // if not present in old list add it
    for (const tag of fields.tags! as unknown as string[]) {
      const isNew = !transfer.tags?.find(currentTag => currentTag.color === tag);
      if (!isNew) continue;
      currentTags.push({ color: tag, date: new Date() });
    }
    transfer.tags = currentTags;
  }

  if (fields.tainted === true) {
    if (!internalData) throw new Error(`taint can only occur internally`);
    if (transfer.status !== "in progress") throw new Error(`taint can only occur on in progress transfers`);

    if (transfer.order) {
      const order_id = transfer.order._id;
      const transfer_id = transfer._id;
      postSaveFunctions.push(async function () {
        try {
          const order = await editOrder(order_id, { status: "draft" }, user, session, {
            event: "Transfer tainted",
            related: `transfer ${transfer_id}`,
          });
          // Don't call save() on the returned order as editOrder already handles saving
          // This prevents the VersionError: No matching document found for id version modifiedPaths
        } catch (err: any) {
          console.log(err);
          if (err instanceof ClientError || err instanceof Joi.ValidationError) {
            // Handle validation errors silently
          } else {
            throw err;
          }
        }
      });
    }

    transfer.tainted = true;
    transfer.events?.push(
      createEvent(
        user,
        `Transfer tainted due to item misplacement`,
        "Transfert entaché en raison d'un article égaré",
        internalData.related
      )
    );
  }

  if (fields.status === "pending" && transfer.status !== "pending") {
    if (transfer.status === "in progress") {
      await ensureContainerNotSent(transfer.container._id);
      await removeTransferFromContainer(transfer._id, transfer.container._id, session);
    }
    await releaseTransferItems(transfer._id, user, session);
    // @ts-ignore
    transfer.status = "pending";
    transfer.container = undefined;
    transfer.items = [];
    transfer.events!.push(createEvent(user, "Transfer pending", "Transfert en attente"));
  }

  if (fields.status === "in progress" && transfer.status !== "in progress") {
    const container = await getCurrentContainer({
      user: user as IUser & { role: "warehouse" },
      to_warehouse_id: transfer.to_warehouse._id,
      session,
    });

    const transfer_info = {
      _id: transfer._id,
      to_city: transfer.to_city,
      from_city: transfer.from_city,
    };

    const items = await validateTransferItems(
      transfer_info,
      container,
      user.warehouse!._id,
      fields.items!,
      user,
      session,
      !!transfer.order && transfer.locked_items ? transfer.order._id : undefined
    );

    transfer.items = items.map(it => ({
      _id: it._id,
      product: { _id: it.product._id },
    }));
    // @ts-ignore
    transfer.status = "in progress";
    transfer.container = container;
    transfer.events!.push(createEvent(user, "Transfer in progress", "Transfert en route"));

    await addTransferToContainer(transfer, container._id, session);
  }

  if (fields.status === "cancelled" && transfer.status !== "cancelled") {
    let old_status = transfer.status;

    // deliberate request to cancel transfer
    if (!internalData) {
      if (transfer.status !== "pending") {
        throw new ClientError(
          `cannot cancel ${transfer.status} transfer`,
          `impossible d'annuler un transfert ${transfer.status}`
        );
      }

      await unreserveTransferItems(transfer._id, user, session);

      if (transfer.order) {
        try {
          const order = await editOrder(transfer.order._id, { status: "draft" }, user, session, {
            event: "Transfer Cancelled",
            related: `transfer ${transfer._id}`,
          });
          await order.save({ session });
        } catch (err) {
          console.log(err);
          console.log(`failed to make transfer ${transfer._id} order ${transfer.order._id} 'draft'`);
        }
      }

      transfer.items = [];
      transfer.container = undefined;
      transfer.order = undefined;
      transfer.events!.push(createEvent(user, "Transfer cancelled", "Transfert annulé"));
      // @ts-ignore
      transfer.status = "cancelled";
      // @ts-ignore
      transfer.reserved = false;
    }
    if (internalData) {
      if (transfer.order) {
        transfer.events!.push(
          createEvent(user, "Transfer Seperated from Order", "Transfert séparé de la commande", `order ${transfer.order._id}`)
        );
        transfer.order = undefined;
      }

      // @ts-ignore
      if (old_status === "cancelled") {
        // do nothing silently
      }
      // @ts-ignore
      if (old_status === "fulfilled") {
        // do nothing silently
      }

      if (old_status === "pending") {
        await unreserveTransferItems(transfer._id, user, session);
        transfer.reserved = false;
        // @ts-ignore
        transfer.status = "cancelled";
        transfer.events!.push(
          createEvent(
            user,
            `Transfer cancelled ${internalData?.event}`,
            `Transfert annulé ${internalData?.event}`,
            internalData?.related
          )
        );
      }

      if (old_status === "in progress") {
        transfer.events!.push(
          createEvent(
            user,
            `Cancel transfer attempted ${internalData?.event}`,
            `Annulement de transfert tenté ${internalData?.event}`,
            internalData?.related
          )
        );
        // throw new ClientError("Transfer is in progress", "Le transfert est en route");
        // try {
        //   await ensureContainerNotSent(transfer.container!._id);
        //   await removeTransferFromContainer(transfer._id, transfer.container!._id, session);
        //   await releaseTransferItems(transfer._id, user, session, true);
        //   transfer.reserved_items = undefined;
        //   transfer.reserved = false;
        //   transfer.items = [];
        //   transfer.container = undefined;
        //   transfer.order = undefined;
        //   // @ts-ignore
        //   transfer.status = "cancelled";
        //   transfer.events.push(createEvent(user, `Transfer cancelled ${internalData?.event}`, `Transfert annulé ${internalData?.event}`, internalData?.related));
        // } catch (error) {
        //   console.log(`could not cancel transfer due to ${error.message}`);
        // }
      }
    }
  }

  if (fields.status === "fulfilled") {
    // all items have been scanned
    const stillHasItems = await Item.findOne(
      {
        "transfer._id": transfer._id,
        "container._id": transfer.container!._id,
      },
      undefined,
      { session, projection: { _id: 1 }, lean: true }
    );

    console.log(`still has Items ${stillHasItems ? "yes" : "no"}`);

    if (!stillHasItems || fields.force) {
      transfer.status = "fulfilled";

      // not integral if there are items from the transfer in wrong warehouse
      const misplacedItem = await Item.findOne(
        {
          "previous_state.transfer._id": transfer._id,
          expected_warehouse: { $exists: true },
        },
        undefined,
        { session, projection: { _id: 1 }, lean: true }
      );

      transfer.integral = !stillHasItems && !misplacedItem;

      if (fields.force) await handleStuckItems(transfer._id, session);
      await createTransferPayments(transfer, session);
      const detail = transfer.integral ? "integral" : "partial";
      transfer.events!.push(createEvent(user, `Transfer fulfilled (${detail})`, `Transfert terminé (${detail})`));

      if (transfer.order) {
        const order_id = transfer.order._id;
        const transfer_id = transfer._id;

        postSaveFunctions.push(async function () {
          try {
            const order = await editOrder(order_id, { status: "pending" }, user, session, {
              event: "transfer fulfilled",
              related: `transfer ${transfer_id}`,
            });
            await order.save({ session });
            // @ts-ignore
          } catch (err: Error) {
            console.log(err);
            if (err instanceof ClientError || err instanceof Joi.ValidationError) {
            } else {
              throw err;
            }
          }
        });
      }
    }
  }

  if (postSaveFunctions.length > 0) {
    for (const func of postSaveFunctions) {
      await func();
    }
  }

  if (internalData) return transfer;

  await transfer.save({ session });
  return transfer;
};
