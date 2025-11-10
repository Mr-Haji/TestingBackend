import ClientError from "@linked/errors/ClientError";
import { reqUser } from "@defs/request";
import { getCityWarehouse } from "../utils";
import { validateAddContainer } from "../validation/add";
import Container from "@models/Container";
import { ClientSession } from "mongoose";
import { createEvent, getListWarehouse } from "@config/utils/misc";
import { IContainer } from "@defs/container";

export const addContainer = async (data: any, user: reqUser, session: ClientSession) => {
  const fields = await validateAddContainer(data);
  if (user.role !== "warehouse")
    throw new ClientError(`${user.role} not allowed to create container`, `${user.role} non autorisé à créer un conteneur`);

  let to_warehouse: IContainer["to_warehouse"] | undefined = undefined;

  if (fields.to_warehouse_id) {
    to_warehouse = await getListWarehouse(fields.to_warehouse_id);
  }

  if (fields.to_warehouse_city) {
    to_warehouse = await getCityWarehouse(fields.to_warehouse_city);
  }

  if (to_warehouse!._id === user.warehouse!._id) {
    throw new ClientError("Warehouse is not receiving the container", "Le depot n'est pas le destinataire du conteneur");
  }

  const container = new Container({
    from_warehouse: await getListWarehouse(user),
    to_warehouse,
    status: "pending",
    events: [createEvent(user, "Container created", "Conteneur créé")],
  });

  return await container.save({ session });
};
