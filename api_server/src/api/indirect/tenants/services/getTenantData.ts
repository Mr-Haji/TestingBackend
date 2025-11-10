import ClientError from "@config/linked/errors/ClientError";
import User from "@models/User";

export const getTenantData = async (id: string) => {
  const user = await User.findOne({ role: "tenant", "tenant._id": id }, "-tenant.bank").lean();
  if (!user?.tenant) throw new ClientError(`Tenant ${id} not found`);

  return user.tenant;
};
