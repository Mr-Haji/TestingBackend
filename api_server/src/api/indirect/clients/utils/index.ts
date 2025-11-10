import ClientError from "@config/linked/errors/ClientError";
import User from "@models/User";

export const validateMemberLimitReached = async (client_id: string) => {
  const quota = 20;
  const noMembers = await User.countDocuments({ "client._id": client_id });
  if (noMembers <= quota) return;
  throw new ClientError("maximum allowed members are created", "le maximum de membres autorisés est créé");
};
