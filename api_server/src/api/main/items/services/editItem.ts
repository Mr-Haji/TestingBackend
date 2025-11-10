import ClientError from "@linked/errors/ClientError";
import { createEvent, getListDeliverer, getListWarehouse } from "@config/utils/misc";
import { reqUser } from "@defs/request";
import Item from "@models/Item";
import { ClientSession } from "mongoose";
import {
  ensureContainerHasArrived,
  ensureReservedOrderNotInProgress2,
  handleDelivererTakeItem,
  handleWarehouseTakeItem,
  orderRequiresResend,
  orderSurplusLockedItems,
  updateItemsOrdersTracked,
  validateManualItemLock,
} from "../utils";
import { validateEditItem } from "../validation/edit";
import { editTransfer } from "../../transfers/services/editTransfer";
import { editOrder } from "../../orders/services/editOrder";
import Joi from "joi";
import User from "../../../../config/linked/models/User";
import { getReqUser } from "../../../side/auth/utils/misc";

// fix
export const editItem = async (id: string, data: any, user: reqUser, session: ClientSession, internalData?: any) => {
  let item = await Item.findOne({ _id: id }, "+previous_state");

  if (!item) {
    throw new ClientError("item not found", "article introuvable");
  }

  let isOwner = false;
  if (item.warehouse?._id === user.warehouse?._id) isOwner = true;
  if (item.deliverer?._id === user._id) isOwner = true;

  const postSaveFunctions: Array<() => Promise<void>> = [];
  const fields = await validateEditItem(data, item.status, user.role, isOwner);

  if (item.status === "delivered" && !item.replacement_order) {
    if (!item.locked_order) {
      throw new ClientError("Cannot edit item that is delivered", "Impossible de modifier un article livré");
    } else {
      const surplusLocked = await orderSurplusLockedItems(item.locked_order._id);
      // there was a surplus of locked items
      if (surplusLocked) {
        item.events!.push(
          createEvent(user, `Item unlocked from order`, "Article débloqué de la commande", `order ${item.locked_order._id}`)
        );
        item.locked_order = undefined;
      } else {
        throw new ClientError("Cannot edit item that is delivered", "Impossible de modifier un article livré");
      }
    }
  }

  if (fields.status === "with deliverer") {
    item.previous_state!.status = item.status;

    if (user.role !== "deliverer" && user.role !== "warehouse") {
      throw new ClientError(
        `${user.role} cannot make item with deliverer`,
        `${user.role} ne peut pas faire un article avec un livreur`
      );
    }

    if (user.role === "deliverer") {
      if (item.status === "with deliverer" && isOwner && !internalData) {
        throw new ClientError(`Item ${item._id} already in inventory`, `Article ${item._id} déjà en stock`);
      }

      if (item.warehouse!._id !== user.deliverer.warehouse._id) {
        throw new ClientError(`Item does not belong to your warehouse`, `Article n'appartient pas à votre depot`);
      }

      item = await handleDelivererTakeItem(item, user, session);
      item.deliverer = await getListDeliverer(user);
      item.events!.push(createEvent(user, "Item taken by deliverer", "Article pris par livreur"));
      item.status = "with deliverer";
    }

    if (user.role === "warehouse") {
      if (item.status === "with deliverer" && item.deliverer._id === fields.deliverer_id && !internalData) {
        throw new ClientError(`Item ${item._id} already with this deliverer`, `Article ${item._id} déjà avec ce livreur`);
      }

      if (!fields.deliverer_id) {
        throw new ClientError(`deliverer_id is required`, `deliverer_id est requis`);
      }
      const deliverer = await getReqUser({ _id: fields.deliverer_id, "deliverer.warehouse._id": user.warehouse._id });
      if (deliverer?.role !== "deliverer") {
        throw new ClientError(`Deliverer not found`, `Livreur introuvable`);
      }

      item = await handleDelivererTakeItem(item, deliverer, session);
      item.deliverer = await getListDeliverer(deliverer);
      item.events!.push(
        createEvent(user, `Item given to deliverer ${deliverer._id}`, `Article donné au livreur ${deliverer._id}`)
      );

      item.status = "with deliverer";
    }

    //

    //
  }

  if (fields.status === "available") {
    if (user.role !== "warehouse") {
      throw new ClientError(`${user.role} cannot make item available`, `${user.role} ne peut pas faire un article disponible`);
    }

    let isSameUser = false;
    const lastUserName = item.warehouse?.user?.name || item.deliverer?.name || '';
    if (item.warehouse?.user?._id === user._id) {
      isSameUser = true;
    }
    if (item.deliverer?._id === user._id) {
      isSameUser = true;
    }

    if (item.status === "available" && isSameUser) {
      item.events!.push(
        createEvent(user, `User ${user.name} has rescanned item`, `L'utilisateur ${user.name} a rescanné l'article`)
      );
      item.markModified("previous_state");
      await item.save();  // Save without session
      throw new ClientError(
        `Item ${item._id} was already scanned by ${lastUserName}`,
        `Article ${item._id} a déjà été scanné par ${lastUserName}`
      );
    }

    if (item.status === "available" && isSameUser) {
      throw new ClientError(`Item ${item._id} already in inventory`, `Article ${item._id} déjà en stock`);
    }

    if (item.status === "undergoing transfer") {
      if (isOwner) {
        throw new ClientError(
          `item is undergoing transfer ${item.transfer._id}`,
          `article en cours de transfert ${item.transfer._id}`
        );
      }

      // schedule to run after save
      const transfer_id = item.transfer._id;
      const item_id = item._id;
      postSaveFunctions.push(async function() {
        try {
          const transfer = await editTransfer(transfer_id, { status: "fulfilled" }, user, session, {
            event: `item scanned`,
            related: `item ${item_id}`,
          });
          await transfer.save({ session });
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

    // if (item.reserved_order) {
    //   await ensureReservedOrderNotInProgress2(item, session); /// causing issues?
    // }
    //

    item.previous_state!.status = item.status;
    item.previous_state!.transfer = item.transfer;
    if (item.warehouse?._id !== user.warehouse._id) {
      item.previous_state!.warehouse = item.warehouse;
    }

    // if scanning a locked item returning to main warehouse => unlock
    if (item.previous_state!.status === "undergoing transfer" && user.warehouse.main && item.locked_order) {
      // if item is back to main warehouse => if its locked check for the order => if order is not cancelled keep locked
      const requiresResend = await orderRequiresResend(item.locked_order._id);
      // perhaps order has been cancelled
      if (!requiresResend) {
        item.events!.push(
          createEvent(user, `Item unlocked from order`, "Article débloqué de la commande", `order ${item.locked_order._id}`)
        );
        item.locked_order = undefined;
      } else {
        // item locked for an order has returned to main warehouse. try to send order again
        const item_id = item._id;
        const order_id = item.locked_order._id;
        postSaveFunctions.push(async function() {
          try {
            const order = await editOrder(order_id, { status: "pending" }, user, session, {
              event: `item returned to main warehouse`,
              related: `item ${item_id}`,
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
    //
    if (item.container) {
      // if item is scanned from wrong warehouse
      if (item.container.to_warehouse?._id !== user.warehouse?._id) {
        item.expected_warehouse = { _id: item.container.to_warehouse._id, city: item.container.to_warehouse.city };
        item.events!.push(
          createEvent(
            user,
            `Item erroneously taken by warehouse ${user.warehouse?.city} (expected destination: warehouse ${item.container.to_warehouse.city}, container: ${item.container._id})`,
            `Article pris par erreur par le depot ${user.warehouse?.city} (destination attendu: depot ${item.container.to_warehouse.city}, container: ${item.container._id})`
          )
        );

        const item_id = item._id;
        const transfer_id = item.transfer!._id; // should be defined  if item is in container
        postSaveFunctions.push(async function() {
          try {
            const transfer = await editTransfer(transfer_id, { tainted: true }, user, session, {
              event: `item misplaced`,
              related: `item ${item_id}`,
            });
            await transfer.save({ session });
            // @ts-ignore
          } catch (err: Error) {
            console.log(err);
            if (err instanceof ClientError || err instanceof Joi.ValidationError) {
            } else {
              throw err;
            }
          }
        });
      } else {
        // if item is scanned from correct warehouse
        await ensureContainerHasArrived(item.container._id, user, session);
        item.events!.push(
          createEvent(
            user,
            `Item resolved from container ${item.container.to_warehouse.city}`,
            `Article résolu depuis le conteneur ${item.container.to_warehouse.city}`,
            `container ${item.container._id}`
          )
        );
      }
    } else {
      if (!isOwner) {
        item.events!.push(
          createEvent(
            user,
            `Item erroneously taken by warehouse (belongs to ${item.warehouse?.city})`,
            `Article pris par erreur par le depot (appartenant à ${item.warehouse?.city})`
          )
        );
      } else {
        item.events!.push(createEvent(user, "Item taken by warehouse", "Article pris par depot"));
      }
    }

    item = await handleWarehouseTakeItem(item, session);

    await updateItemsOrdersTracked([item._id], "available", user.warehouse.main, session);

    item.status = "available";
    item.transfer = undefined;
    item.container = undefined;
    item.reserved_transfer = undefined;
    item.deliverer = undefined;
    item.warehouse = await getListWarehouse(user);
  }

  if (typeof fields.locked_order_id === "string") {
    if (item.locked_order && fields.locked_order_id === "") {
      // if item si still reserved make order unreserve items first to avoid unlocking an item that's reserved and leaving an unreserved item locked
      if (item.reserved_order?._id === item.locked_order._id) {
        throw new ClientError(
          `Item is still reserved for order ${item.reserved_order._id}`,
          `Article est toujours réservé pour la commande ${item.reserved_order._id}`
        );
      } else if (item.reserved_order) {
        console.log(
          `DEBUG: item was locked for order ${item.locked_order._id} while being reserved for order ${item.reserved_order._id}`
        );
      }

      item.events!.push(
        createEvent(
          user,
          `Item unlocked from order ${item.locked_order._id}`,
          `Article débloqué de la commande ${item.locked_order._id}`
        )
      );
      item.locked_order = undefined;
    } else {
      if (item.reserved_order) {
        throw new ClientError(
          `Item is reserved for order ${item.reserved_order._id}`,
          `Article réservé pour la commande ${item.reserved_order._id}`
        );
      }

      if (item.reserved_transfer) {
        throw new ClientError(
          `Item is reserved for transfer ${item.reserved_transfer._id}`,
          `Article réservé pour le transfert ${item.reserved_transfer._id}`
        );
      }

      if (item.locked_order) {
        throw new ClientError(
          `Item is locked for order ${item.locked_order._id}`,
          `Article bloqué pour la commande ${item.locked_order._id}`
        );
      }

      await validateManualItemLock(fields.locked_order_id, item.product);
      item.locked_order = { _id: fields.locked_order_id };
      item.events!.push(
        createEvent(
          user,
          `Item manually locked for order ${item.locked_order._id}`,
          `Article manuellement bloqué pour la commande ${item.locked_order._id}`,
        ),
      );
    }
  }

  if (fields.last_inventory_scan) {
    item.last_inventory_scan = fields.last_inventory_scan;
  }

  // no more missing, just return;
  // if (fields.status === "missing") {
  //   //
  //   item.previous_state.status = item.status;
  //   //
  //   await handleItemMissing(item, user, session);
  //   item.status = "missing";
  //   item.events.push(createEvent(user, "Item declared missing", "Article marqué comme manquant"));
  // }

  item.markModified("previous_state");
  await item.save({ session });
  if (postSaveFunctions.length > 0) {
    for (const func of postSaveFunctions) {
      await func();
    }
  }
  return item;
};
