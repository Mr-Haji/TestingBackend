import User from "@models/User";
import { getOrCreateAPIToken } from "@modulesB/auth/_keys/utils";

export const getWarehouseDelAsOptions = async (warehouse_id: string) => {
  const users = await User.find({
    role: "deliverer",
    "deliverer.warehouse._id": warehouse_id,
    active: true,
    deleted: { $ne: true },
  }).lean();

  const options: { _id: string; name: string }[] = [];

  for (const user of users) {
    options.push({ _id: user._id, name: user.name });
  }

  return options;
};
