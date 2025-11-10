import { IClient } from "@defs/client";
import { IUser } from "@defs/user";

import { reqUser } from "@defs/request";
import User from "@models/User";
import { FilterQuery, QueryOptions, connection } from "mongoose";
import { processClientsFilter, processRawClients } from "../utils/processing";

export const getClients = async (
  filter: FilterQuery<IUser & { role: "client" }> = {},
  options: QueryOptions = {},
  user: reqUser
) => {
  filter = processClientsFilter(filter, user);

  const client_ids = await connection.collection("users").distinct("client._id", { role: "client" });

  const users = await User.find({ ...filter, role: "client", "client._id": { $in: client_ids }, isMainUser: true }, undefined, {
    ...options,
    projection: "client",
  }).lean();

  return await processRawClients(
    users.map(user => user.client!),
    user
  );
};
