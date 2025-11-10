import User from "@models/User";

export const getMembers = async (client_id: string, except_id: string) => {
  const members = await User.find({ "client._id": client_id, _id: { $ne: except_id } }, "name phone").lean();

  return members;
};
