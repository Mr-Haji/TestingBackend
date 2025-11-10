import ClientError from "@linked/errors/ClientError";
import { escapeRegex } from "@config/utils/misc";
import { ICycle } from "@defs/cycle";
import { IOrder } from "@defs/order";
import { IPayment } from "@defs/payment";
import { reqUser } from "@defs/request";
import { IUser } from "@defs/user";
import AdminPayment from "@models/AdminPayment";
import Cycle from "@models/Cycle";
import User from "@models/User";
import { connection, FilterQuery } from "mongoose";
import { processOrdersFilter } from "../../../main/orders/utils/processing";
import { processPickupsFilter } from "../../../main/pickups/utils/processing";
import { processCyclesFilter } from "../../../main/cycles/utils/processing";
import { processTransfersFilter } from "../../../main/transfers/utils/processing";
import { processContainersFilter } from "../../../main/containers/utils/processing";
import { processTicketFilter } from "../../../main/tickets/utils/processing";
import { processPurgesFilter } from "../../../main/purges/utils/processing";

export const getCounts = async (model: string, filter: any, user: reqUser) => {
  filter ??= {};

  if (!["admin", "followup", "commercial"].includes(user.role)) {
    filter["deleted"] = { $ne: true };
  }

  // if (filter["deliverer_id"]) {
  //   filter["deliverer._id"] = filter["deliverer_id"];
  //   delete filter["deliverer_id"];
  // }

  let initialModel = model;
  switch (model) {
    case "orders":
      filter = await processOrdersFilter(filter, user, true);
      break;
    case "transfers":
      filter = await processTransfersFilter(filter, user, true);
      break;
    case "pickups":
      filter = await processPickupsFilter(filter, user, true);
      break;
    case "tickets":
      filter = await processTicketFilter(filter, user);
      break;
    case "cycles":
      filter = await processCyclesFilter(filter, user, true);
      break;
    case "containers":
      filter = await processContainersFilter(filter, user, true);
      break;
    case "purges":
      filter = await processPurgesFilter(filter, user);
      break;
    case "clientCycles":
      model = "cycles";
      filter = await processCyclesFilter({ ...filter, "to.account": "client" }, user, true);
      break;
    case "warehouseCycles":
      model = "cycles";
      filter = await processCyclesFilter({ ...filter, "from.account": "warehouse" }, user, true);
      break;
    case "delivererToWarehouseCycles":
      model = "cycles";
      filter = processCyclesFilter({ ...filter, "from.account": "deliverer", "to.account": "warehouse" }, user, true);
      break;
    case "tenantCycles":
      model = "cycles";
      filter["to.account"] = "tenant";
      break;
    case "invoices":
      const cycle_filter: FilterQuery<ICycle> = {};
      if (user.role === "client") {
        cycle_filter["to.client._id"] = new RegExp(escapeRegex(user.client._id));
      }
      if (user.role === "warehouse") {
        const regex = new RegExp(escapeRegex(user.warehouse._id));
        cycle_filter["$or"] = [
          { "to.warehouse._id": regex },
          { "from.warehouse._id": regex },
          { "payments.created_by._id": user._id },
        ];
      }

      const cycles = await Cycle.find(
        cycle_filter,
        "from.account from.warehouse._id payments.status payments.type payments.created_by._id"
      ).lean();
      const payments: IPayment[] = [];
      if (user.role !== "warehouse") {
        console.log("...gi...");
        //  RangeError: Maximum call stack size exceeded
        // payments.push(...cycles.map(cy => cy.payments).flat());
        for (const cycle of cycles) {
          payments.push(...cycle.payments);
        }
      } else {
        for (const cycle of cycles) {
          console.log("...go...");
          // his own cycle
          if (cycle.from.account === "warehouse" && cycle.from.warehouse._id === user.warehouse._id) {
            payments.push(...cycle.payments);
            continue;
          }
          //  not his cycle
          for (const payment of cycle.payments) {
            if (payment.type === "other" && payment.created_by?._id === user._id) {
              payments.push(payment);
              continue;
            }
          }
        }
      }

      const counts = payments.reduce(countStatuses, {});
      if (["admin", "payman"].includes(user.role)) {
        counts["admin"] = await AdminPayment.countDocuments();
      }
      return counts;
      break;
    case "warehouses":
      {
        const users = await User.find({ role: "warehouse", isMainUser: true }, "active warehouse.active deleted").lean();

        const val: { [key: string]: number } = {};

        for (const user of users) {
          if (user.deleted) {
            val["deleted"] ??= 0;
            val["deleted"] += 1;
            continue;
          }
          if (!user.active || !user.warehouse?.active) {
            val["inactive"] ??= 0;
            val["inactive"] += 1;
            continue;
          }

          val["active"] ??= 0;
          val["active"] += 1;
        }
        return val;
      }
      break;
    case "clients":
      {
        const filter: any = { role: "client", isMainUser: true };

        if (user.role === "commercial" && !user.isMainUser) {
          filter["client.assigned_commercial._id"] = user._id;
        }

        if (user.role === "followup" && !user.isMainUser) {
          filter["client.assigned_followup._id"] = user._id;
        }

        const users = await User.find(
          filter,
          "deleted active identity_verified client.assigned_commercial._id client.assigned_followup._id"
        ).lean();
        const val: { [key: string]: number } = {};

        if (user.role === "commercial" && user.isMainUser) {
          val["unassigned"] = (users as any[]).filter(
            usr => usr.active && usr.identity_verified && !usr.deleted && !usr.client?.assigned_commercial
          ).length;

          val["assigned"] = (users as any[]).filter(
            usr => usr.active && usr.identity_verified && !usr.deleted && !!usr.client?.assigned_commercial
          ).length;
        }

        if (user.role === "followup") {
          if (user.isMainUser) {
            val["unassigned"] = (users as any[]).filter(
              usr => usr.active && usr.identity_verified && !usr.deleted && !usr.client?.assigned_followup
            ).length;
          }

          val["assigned"] = (users as any[]).filter(
            usr => usr.active && usr.identity_verified && !usr.deleted && !!usr.client?.assigned_followup
          ).length;

          // only sending followup this status option
          return val;
        }

        for (const user of users) {
          if (user.deleted) {
            val["deleted"] ??= 0;
            val["deleted"] += 1;
            continue;
          }
          if (!user.active) {
            val["inactive"] ??= 0;
            val["inactive"] += 1;
            continue;
          }
          if (!user.identity_verified) {
            val["not verified"] ??= 0;
            val["not verified"] += 1;
            continue;
          }
          val["active"] ??= 0;
          val["active"] += 1;
        }
        return val;
      }
      break;
    case "deliverers": {
      const filter: FilterQuery<IUser> = { role: "deliverer" };
      if (user.role === "warehouse") filter["deliverer.warehouse._id"] = user.warehouse!._id;

      const users = await User.find(filter, "active deleted");
      const val: { [key: string]: number } = {};

      for (const user of users) {
        if (user.deleted) {
          val["deleted"] ??= 0;
          val["deleted"] += 1;
          continue;
        }
        if (!user.active) {
          val["inactive"] ??= 0;
          val["inactive"] += 1;
          continue;
        }
        val["active"] ??= 0;
        val["active"] += 1;
      }
      return val;
      break;
    }
    default:
      throw new ClientError(`No data for ${model}`, `Aucune donnée pour ${model}`);
  }

  const docs = await connection
    .collection(model)
    .find(filter, {
      projection: {
        _id: 1,
        pinners: 1,
        refused: 1,
        status: 1,
        desired_date: 1,
        deleted: 1,
        tracked_items: 1,
        total: 1,
        payment_info: 1,
      },
    })
    .toArray();

  return docs.map(doc => temporaryProcessDoc({ ...doc }, user._id, initialModel)).reduce(countStatuses, {});
};

function temporaryProcessDoc(object: Partial<IOrder & any>, user_id: string, model: string) {
  object.pinned = object.pinners?.find((pinner: any) => pinner.user_id === user_id);
  delete object.pinners;

  if (["cancelled", "draft"].includes(object.status)) {
    if (object.tracked_items && object.tracked_items.length > 0) {
      if (object.tracked_items.some((item: any) => !!item.newOrder)) {
        object.status = "returned-changed";
        return object;
      }
      if (object.tracked_items.some((item: any) => item.status === "returned" && !item.newOrder)) {
        object.status = "returned-fully";
        return object;
      }
      if (object.tracked_items.some((item: any) => item.status === "available" && item.isHome && !item.newOrder)) {
        object.status = "returned-warehouse";
        return object;
      }
      if (object.tracked_items.some((item: any) => item.status === "undergoing transfer" && !item.isHome && !item.newOrder)) {
        object.status = "returned-started";
        return object;
      }
      if (object.tracked_items.some((item: any) => item.status === "available" && !item.isHome && !item.newOrder)) {
        object.status = "returned-pending";
        return object;
      }
    }
  }

  if (object.deleted) {
    object.status = "deleted";
    return object;
  }

  if (["pending", "in progress"].includes(object.status) && isPostponed(object.desired_date)) {
    object.status = "postponed";
    return object;
  }

  if (object.refused) {
    object.status = "refused";
    return object;
  }

  if (model === "clientCycles") {
    if (object.status === "active") {
      if (object.total >= 100) object.status = "active-ready";
      else object.status = "active-low";
    }
  }

  if (model === "warehouseCycles" || model === "delivererToWarehouseCycles") {
    if (object.status === "paid") {
      if (object.payment_info) object.status = "paid-justified";
      else object.status = "paid-unjustified";
    }
  }

  return object;
}

const countStatuses = (counts: any, document: any) => {
  counts[document.status] ??= 0;
  counts[document.status] += 1;

  if (document.pinned) {
    counts["pinned"] ??= 0;
    counts["pinned"] += 1;
  }

  return counts;
};

export const isPostponed = (date?: Date | string) => {
  if (!date) return;
  const desired = Date.parse(date as any);
  if (isNaN(desired)) return false;

  const now = new Date();
  const nextDay = new Date().setFullYear(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const tomorrow = new Date(nextDay).setHours(0, 0, 0);
  return desired > tomorrow;

  // const now = Date.now();
  // const msInDay = 1000 * 60 * 60 * 24;
  // const msDifference = desired - now;

  // const daysDifference = msDifference / msInDay;

  // if (daysDifference < 0) return false;

  return true;
};
