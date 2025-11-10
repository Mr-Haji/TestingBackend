import ClientError from "../../../../config/linked/errors/ClientError";
import User from "../../../../config/linked/models/User";
import { reqUser } from "../../../../config/linked/types/request";

export const getPackagingTypes = async (reqUser: reqUser, target_city?: string) => {
  const filter: { [key: string]: any } = { role: "warehouse" };

  if (reqUser.role === "warehouse") filter["warehouse._id"] = reqUser.warehouse._id;
  else {
    if (!target_city) throw new ClientError(`query param 'target_city' required`);
    filter["warehouse.working_cities"] = target_city.toLowerCase();
  }

  const user = await User.findOne(filter, "warehouse.fees.warehouse.packaging.conditions").lean();

  return user?.warehouse?.fees.warehouse.packaging?.conditions || [];
};
