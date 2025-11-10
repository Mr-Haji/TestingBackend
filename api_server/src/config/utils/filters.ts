import { FilterQuery } from "mongoose";
import { reqUser } from "@defs/request";
import { IOrder } from "@defs/order";
import { IPickup } from "@defs/pickup";
import { ITransfer } from "@defs/transfer";
import { ICycle } from "@defs/cycle";
import { IContainer } from "@defs/container";
import { getFollowupClients } from "./misc";
import { ITicket } from "@defs/ticket";
import { INotification } from "@defs/notification";

export async function getUserOrderFilters(user: reqUser, prevFilter = {}) {
  const filter: FilterQuery<IOrder> = { ...prevFilter };

  const extraOrs = filter["$or"] ? { $or: filter["$or"] } : {};
  const extraNors = filter["$nor"] ?? [];

  if (user.role === "client") {
    if (user.isMainUser) {
      filter["client._id"] = user.client._id;
    } else {
      filter["client.user._id"] = user._id;
    }
  }

  if (user.role === "warehouse") {
    filter["$nor"] = [{ status: "awaiting transfer" }, ...extraNors];
    // filter["target.city"] = { $in: user.warehouse.working_cities };
    filter["warehouse._id"] = user.warehouse._id;
    if (!user.warehouse.main) {
      filter["$nor"].push({ status: "awaiting pickup" });
    }
  }

  if (user.role === "deliverer") {
    filter["$or"] = [{ "deliverer._id": user._id, ...extraOrs }];
    filter["$nor"] = [
      { status: { $in: ["fulfilled", "cancelled", "awaiting pickup", "awaiting transfer", "draft"] } },
      ...extraNors,
    ];
  }

  if (user.role === "followup") {
    if (!user.isMainUser) {
      filter["client._id"] = { $in: await getFollowupClients(user._id) };
    }
  }

  if (user.role === "warehouse" || user.role === "followup") {
    if (user.access_restrictions?.statuses?.["orders"]?.length) {
      filter["$nor"] ??= [];
      filter["$nor"].push({ status: { $in: user.access_restrictions.statuses["orders"] as IOrder["status"][] } });
    }
  }

  return filter;
}

export async function getUserPickupFilters(user: reqUser, prevFilter = {}) {
  const filter: FilterQuery<IPickup> = { ...prevFilter };
  const extraOrs = filter["$or"] ? { $or: filter["$or"] } : {};
  const extraNors = filter["$nor"] ?? [];

  if (user.role === "client") {
    if (user.isMainUser) {
      filter["client._id"] = user.client._id;
    } else {
      filter["client.user._id"] = user._id;
    }
  }

  if (user.role === "warehouse") {
    filter["$or"] = [
      { "warehouse._id": user.warehouse._id, ...extraOrs },
      {
        warehouse: { $exists: false },
        "target.city": { $in: user.warehouse.working_cities },
        ...extraOrs,
      },
    ];
  }

  if (user.role === "deliverer") {
    filter["type"] = "paid";
    filter["$or"] = [{ "deliverer._id": user._id, ...extraOrs }];
    // @ts-ignore
    filter["$nor"] = [{ status: "fulfilled" }, { status: "cancelled" }, ...extraNors];
  }

  if (user.role === "followup") {
    if (!user.isMainUser) {
      filter["client._id"] = { $in: await getFollowupClients(user._id) };
    }
  }

  if (user.role === "warehouse" || user.role === "followup") {
    if (user.access_restrictions?.statuses?.["pickups"]?.length) {
      filter["$nor"] ??= [];
      filter["$nor"].push({ status: { $in: user.access_restrictions.statuses["pickups"] as IPickup["status"][] } });
    }
  }

  return filter;
}

export async function getUserTransferFilters(user: reqUser, prevFilter = {}) {
  const filter: FilterQuery<ITransfer> = { ...prevFilter };
  const extraOrs = filter["$or"] ? { $or: filter["$or"] } : {};
  const extraNors = filter["$nor"] ?? [];

  if (user.role === "client") {
    if (user.isMainUser) {
      filter["client._id"] = user.client._id;
    } else {
      filter["client.user._id"] = user._id;
    }
    filter["order"] = { $exists: false };
  }

  if (user.role === "warehouse") {
    filter["$or"] = [
      { "from_warehouse._id": user.warehouse._id, ...extraOrs },
      {
        from_warehouse: { $exists: false },
        from_city: { $in: user.warehouse.working_cities },
        ...extraOrs,
      },
    ];
  }

  if (user.role === "followup") {
    if (!user.isMainUser) {
      filter["client._id"] = { $in: await getFollowupClients(user._id) };
    }
  }

  if (user.role === "warehouse" || user.role === "followup") {
    if (user.access_restrictions?.statuses?.["transfers"]?.length) {
      filter["$nor"] ??= [];
      filter["$nor"].push({ status: { $in: user.access_restrictions.statuses["transfers"] as ITransfer["status"][] } });
    }
  }

  return filter;
}

export function getUserCyclesFilters(user: reqUser, prevFilter:FilterQuery<ICycle> = {}) {
  const filter: FilterQuery<ICycle> = { ...prevFilter };
  const extraOrs = filter["$or"] ? { $or: filter["$or"] } : {};
  const extraNors = filter["$nor"] ?? [];

  if (user.role === "client") {
    filter["to.client._id"] = user.client._id;
  }

  if (user.role === "tenant") {
    filter["to.tenant._id"] = user.tenant._id;
  }

  if (user.role === "deliverer") {
    filter["from.deliverer._id"] = user._id;
  }

  if (user.role === "warehouse") {
    if (prevFilter["from.deliverer._id"] || prevFilter["to.account"] === 'warehouse' || prevFilter.show_deliverer_payments) {
      filter["to.warehouse._id"] = user.warehouse._id;
      delete filter.show_deliverer_payments;
    } else {
      filter["from.warehouse._id"] = user.warehouse._id;
    }
  }

  if (user.role === "payman") {
    filter["to.account"] === "admin";
  }

  if (user.role === "warehouse") {
    if (user.access_restrictions?.statuses?.["cycles"]?.length) {
      filter["$nor"] ??= [];
      filter["$nor"].push({ status: { $in: user.access_restrictions.statuses["cycles"] as ICycle["status"][] } });
    }
  }

  return filter;
}

export function getUserContainersFilters(user: reqUser, prevFilter = {}) {
  const filter: FilterQuery<IContainer> = { ...prevFilter };
  const extraOrs = filter["$or"] ? { $or: filter["$or"] } : {};
  const extraNors = filter["$nor"] ?? [];

  if (user.role === "warehouse") {
    filter["$or"] = [
      { "to_warehouse._id": user.warehouse._id, ...extraOrs },
      { "from_warehouse._id": user.warehouse._id, ...extraOrs },
    ];
  }

  if (user.role === "warehouse" || user.role === "followup") {
    if (user.access_restrictions?.statuses?.["containers"]?.length) {
      filter["$nor"] ??= [];
      filter["$nor"].push({ status: { $in: user.access_restrictions.statuses["containers"] as IContainer["status"][] } });
    }
  }

  return filter;
}

export function getUserTicketFilters(user: reqUser, prevFilter = {}) {
  const filter: FilterQuery<ITicket> = { ...prevFilter };

  if (user.role === "client") {
    filter["client._id"] = user.client._id;
  }

  if (user.role === "followup") {
    const opts = [{ followup: { $exists: false } }, { "followup._id": user._id }];

    if (filter["$or"]?.length) {
      filter.$or = filter.$or.map(cond => ({ ...cond, $or: opts }));
    } else {
      filter["$or"] = opts;
    }
  }
  if (user.role === "followup") {
    if (user.access_restrictions?.statuses?.["tickets"]?.length) {
      filter["$nor"] ??= [];
      filter["$nor"].push({ status: { $in: user.access_restrictions.statuses["tickets"] as ITicket["status"][] } });
    }
  }
  return filter;
}

export function getUserNotificationFilters(user: reqUser, prevFilter = {}) {
  const filter: FilterQuery<INotification> = { ...prevFilter };
  filter["user._id"] = user._id;
  return filter;
}
