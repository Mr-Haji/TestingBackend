import User from "../../../../config/linked/models/User";

export const getClientFollowup = async (client_id: string) => {
  const user = await User.findOne(
    { role: "client", isMainUser: true, "client._id": client_id },
    "role client.assigned_followup"
  ).lean();
  if (user?.role !== "client") return;
  return user.client?.assigned_followup;
};
