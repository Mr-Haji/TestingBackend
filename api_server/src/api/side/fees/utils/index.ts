import ClientError from "@linked/errors/ClientError";
import { IFees, iordercondition, ipickupcondition, iwarehousecondition, publicFee } from "@defs/fees";
import { IWarehouse } from "@defs/warehouse";
import Fees from "@models/Fees";
import { ClientSession } from "mongoose";
import xlsx from "node-xlsx";

export const CACHE_KEY = `cached-active-packs`;

export const ensureNameUnique = async (fee_name: string) => {};

export const ensurePartofPacks = (packs: string[], pack?: string) => {
  if (pack && packs.includes(pack)) return;
  throw new ClientError(`pack ${pack} is not among fee packs`, `le pack ${pack} n'est pas dans les packs`);
};

export const deactiveAnyActive = async (except_id: string, packs: string[], session: ClientSession) => {
  await Fees.updateMany({ active: true, _id: { $ne: except_id }, packs: packs }, { $set: { active: false } });
};

export const getClientOrderFee = async (warehouse_city: string, target_city: string, client_pack: string, fees?: IFees) => {
  const fixed404Fee = 40;
  if (!fees) {
    fees = await Fees.findOne({ active: true, packs: client_pack }, "order").lean();
  }
  if (!fees) {
    return { _id: "404", fee: fixed404Fee };
  }

  const match = fees.order.conditions.sort(mostSpecificA).find(condition => {
    if (condition.pack) {
      if (condition.pack !== client_pack) return false;
    }

    if (condition.warehouse_city) {
      if (condition.warehouse_city !== warehouse_city) return false;
    }

    if (condition.target_city) {
      if (condition.target_city !== target_city) return false;
    }

    return true;
  });

  if (match) {
    return { _id: match._id, fee: match.fee };
  }
  return { _id: "_default", fee: fixed404Fee /*fees.order._default*/ };
};

export const getClientPickupFee = async (
  warehouse_city: string,
  target_city: string,
  items_count: number,
  client_pack: string
) => {
  client_pack = client_pack.toLowerCase(); // remedial change
  const fees = await Fees.findOne({ active: true, packs: client_pack }, "pickup").lean();
  if (!fees) {
    return { _id: "404", fee: 0 };
  }

  const match = fees.pickup.conditions.sort(mostSpecificB).find(condition => {
    if (condition.pack) {
      if (condition.pack !== client_pack) return false;
    }

    if (condition.warehouse_city) {
      if (condition.warehouse_city !== warehouse_city) return false;
    }

    if (condition.target_city) {
      if (condition.target_city !== target_city) return false;
    }

    if (condition.min_items) {
      if (condition.min_items > items_count) return false;
    }
    if (condition.max_items) {
      if (condition.max_items < items_count) return false;
    }
    return true;
  });
  if (match) {
    return { _id: match._id, fee: match.fee };
  }
  return { _id: "_default", fee: fees.pickup._default };
};

export const getClientRefusalFee = async (target_city: string, client_pack: string) => {
  client_pack = client_pack.toLowerCase(); // remedial change
  const fees = await Fees.findOne({ active: true, packs: client_pack }, "refusal").lean();
  if (!fees?.refusal) {
    return { _id: "404", fee: 0 };
  }

  const match = fees.refusal.conditions.sort(mostSpecificA).find(condition => {
    if (condition.pack) {
      if (condition.pack !== client_pack) return false;
    }
    if (condition.target_city) {
      if (condition.target_city !== target_city) return false;
    }
    return true;
  });

  if (match) {
    return { _id: match._id, fee: match.fee };
  }
  return { _id: "_default", fee: fees.refusal._default };
};

export const getClientTransferFee = async (from_city: string, to_city: string, items_count: number, client_pack: string) => {
  client_pack = client_pack.toLowerCase(); // remedial change
  const fees = await Fees.findOne({ active: true, packs: client_pack }, "transfer").lean();
  if (!fees) {
    return { _id: "404", fee: 0 };
  }
  const match = fees.transfer.conditions.sort(mostSpecificB).find(condition => {
    if (condition.pack) {
      if (condition.pack !== client_pack) return false;
    }
    if (condition.from_city) {
      if (condition.from_city !== from_city) return false;
    }
    if (condition.to_city) {
      if (condition.to_city !== to_city) return false;
    }
    if (condition.min_items) {
      if (condition.min_items > items_count) return false;
    }
    if (condition.max_items) {
      if (condition.max_items < items_count) return false;
    }
    return true;
  });

  if (match) {
    return { _id: match._id, fee: match.per_item ? match.fee * items_count : match.fee };
  }
  return { _id: "_default", fee: fees.transfer._default };
};

export const getClientWarehousingFee = async (warehouse_city: string, days: number, final: boolean, client_pack: string) => {
  client_pack = client_pack.toLowerCase(); // remedial change
  const fees = await Fees.findOne({ active: true, packs: client_pack }, "warehousing").lean();
  if (!fees) {
    return { _id: "404", fee: 0 };
  }
  const match = fees.warehousing.conditions.sort(mostSpecificC).find(condition => {
    if (condition.pack) {
      if (condition.pack !== client_pack) return false;
    }
    if (typeof condition.final !== "undefined") {
      if (condition.final !== final) return false;
    }
    if (condition.warehouse_city) {
      if (condition.warehouse_city !== warehouse_city) return false;
    }
    if (condition.min_days) {
      if (condition.min_days > days) return false;
    }
    if (condition.max_days) {
      if (condition.max_days < days) return false;
    }
    return true;
  });

  if (match) {
    return { _id: match._id, fee: match.fee };
  }
  return { _id: "_default", fee: fees.warehousing._default };
};

export const getWarehouseOrderFee = async (
  fees: IWarehouse["fees"]["warehouse"]["order"],
  target_city: string
): Promise<{ _id: string; fee: number }> => {
  const match = fees.cities.find(fee => {
    if (fee.city !== target_city) return false;
    return true;
  });
  if (match) {
    return { _id: match.city, fee: match.fee };
  }
  return { _id: "_default", fee: fees._default };
};

export const getWarehousePickupFee = async (
  fees: IWarehouse["fees"]["warehouse"]["pickup"],
  target_city: string
): Promise<{ _id: string; fee: number }> => {
  const match = fees.cities.find(fee => {
    if (fee.city !== target_city) return false;
    return true;
  });
  if (match) {
    return { _id: match.city, fee: match.fee };
  }
  return { _id: "_default", fee: fees._default };
};

export const getWarehouseRefusalFee = async (
  fees: IWarehouse["fees"]["warehouse"]["refusal"],
  target_city: string
): Promise<{ _id: string; fee: number }> => {
  const match = fees.cities.find(fee => {
    if (fee.city !== target_city) return false;
    return true;
  });
  if (match) {
    return { _id: match.city, fee: match.fee };
  }
  return { _id: "_default", fee: fees._default };
};

function mostSpecificA(a: iordercondition, b: iordercondition) {
  const num = Object.keys(b).length - Object.keys(a).length;
  return num;
}

function mostSpecificB(a: ipickupcondition, b: ipickupcondition) {
  const num = Object.keys(b).length - Object.keys(a).length;
  return num;
}
function mostSpecificC(a: iwarehousecondition, b: iwarehousecondition) {
  const num = Object.keys(b).length - Object.keys(a).length;
  return num;
}

export const generateSpreadsheet = (public_fees: publicFee): any => {
  const data: any = [["city", "fee"]];

  for (const entry of public_fees.order_fees) {
    data.push([entry.city, entry.fee]);
  }

  const buffer = xlsx.build([{ name: "fees", data }]);

  return buffer;
};

export const convertToSheet = (fees: IFees): any => {
  const types = {
    warehousing: ["fee", "pack", "warehouse_city", "min_days", "max_days", "final"],
    order: ["fee", "pack", "warehouse_city", "target_city"],
    pickup: ["fee", "pack", "warehouse_city", "target_city", "min_items", "max_items"],
    transfer: ["fee", "pack", "from_city", "to_city", "min_items", "max_items", "per_item"],
    refusal: ["fee", "pack", "target_city"],
  };

  const sheets = Object.entries(types).map(([title, headers]) => {
    const rows = (fees as any)[title].conditions.map((condition: any) => {
      return headers.map(header => condition[header] || " ");
    });
    return {
      name: title,
      data: [headers, ...rows],
    };
  });

  return xlsx.build(sheets);
};

export function getSheetConditions(headerValues: string[], rows: any[]) {
  headerValues = headerValues.map(val =>
    val
      .replace(/\(.*\)/, "")
      .trim()
      .toLowerCase()
  );
  const conditions = [];

  for (const row of rows) {
    const condition = headerValues.reduce((object, header, i) => ({ ...object, [header]: row[i]?.toLowerCase().trim() }), {});
    if (Object.values(condition).filter(val => !!val).length < 1) continue;
    conditions.push(condition);
  }

  return conditions;
}

export function accPacks(conditions: { pack: string }[]) {
  return [...new Set(conditions.map(condition => condition.pack))].filter(pack => !!pack);
}
