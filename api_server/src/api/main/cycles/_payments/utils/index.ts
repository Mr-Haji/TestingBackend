import ClientError from "@linked/errors/ClientError";
import User from "@models/User";

export const validateClientID = async (client_id: string) => {
  const user = await User.exists({ "client._id": client_id });
  if (user) return;
  throw new ClientError(`client ${client_id} cant be found`, `client ${client_id} introuvable`);
};

export const validateWarehouseID = async (warehouse_id: string) => {
  const user = await User.exists({ "warehouse._id": warehouse_id });
  if (user) return;
  throw new ClientError(`warehouse ${warehouse_id} cant be found`, `warehouse ${warehouse_id} introuvable`);
};
