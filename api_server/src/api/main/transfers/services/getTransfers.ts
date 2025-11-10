import { reqUser } from "@defs/request";
import { ITransfer } from "@defs/transfer";
import Transfer from "@models/Transfer";
import { FilterQuery, QueryOptions } from "mongoose";
import { processTransfersFilter, processRawTransfers } from "../utils/processing";

export const getTransfers = async (
  filter: FilterQuery<ITransfer> = {},
  options: QueryOptions = {},
  user: reqUser,
  skipFilters?: boolean
) => {
  options.projection ??= { events: { $slice: -1 }, messages: { $slice: -1 } };

  // options.sort ??= {};
  // options.sort["timestamps.updated"] = -1;
  // if (user.role === "client") options.sort["timestamps.last_staff_message"] = -1;
  // else options.sort["timestamps.last_client_message"] = -1;

  if (!skipFilters) {
    filter = await processTransfersFilter(filter, user);
  }

  const transfers = await Transfer.find(filter, undefined, options).lean();
  return await processRawTransfers(transfers, user);
};
