import User from "../../../../config/linked/models/User";

// cache
export const getWarehouseCities = async (_id: string) => {
  const user = await User.findOne({ role: "warehouse", "warehouse._id": _id, isMainUser: true }, "warehouse.working_cities");
  if (!user) {
    console.log(`error: no user found with warehouse._id: ${_id}`);
    return [];
  }

  return user.warehouse!.working_cities;
};
