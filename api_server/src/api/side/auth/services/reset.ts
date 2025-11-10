import { validateRequestToken, validateResetPassword } from "../validation/reset";
import User from "@models/User";
import ClientError from "@linked/errors/ClientError";
import { createToken, verifyToken } from "../utils/token";
import { hashString } from "../utils/encryption";

export const requestReset = async (data: any) => {
  const fields = await validateRequestToken(data);
  const user = await User.findOne(fields, "password").lean();
  if (!user) {
    throw new ClientError(`user not registered`, `utilisateur non enregistré`);
  }
  const token = createToken(
    { user_id: user._id },
    { expiresIn: "60m" },
    user._id + user.password // it will be invalid once password changes
  );

  // send to email or phone?
  console.log("reset token ", token);

  return true;
};

export const resetPassword = async (data: any) => {
  const fields = await validateResetPassword(data);
  const user = await User.findOne(fields, "password");
  if (!user) {
    throw new ClientError(`User not found`, `Utilisateur introuvable`);
  }
  const { data: res, error } = verifyToken(fields.token, user._id + user.password);

  if (error) {
    throw new Error(`invalid token`);
  }
  // unecessary_check
  if (res._id !== user._id) {
    throw new ClientError(`invalid token`, `token invalide`);
  }

  user.password = await hashString(fields.password);
  await user.save();

  // endSessions
  return true;
};
