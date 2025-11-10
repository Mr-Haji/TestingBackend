import ClientError from "@linked/errors/ClientError";
import { checkKeyExists, clearCached, getCached, setCacheExp } from "@config/utils/redis";
import User from "@models/User";
import { fmtPhone } from "../utils/misc";
import { validateGetCode, validateVerifyCode } from "../validation/verify";
import { IUser } from "@defs/user";
import { getTwilioClient } from "../../../../config/utils/twilio";

// // calling twilio hangs the code
// // const twilioClient = twilio(
// // process.env.TWILIO_ACCOUNT_SID!,
// // process.env.TWILIO_AUTH_TOKEN!
// // );
// let twilioClient: any;

export const getVerifyCode = async (data: any) => {
  const fields = await validateGetCode(data);
  const userExists = await checkKeyExists(`unverified:${fields.phone}`);
  if (!userExists) {
    throw new ClientError(`User not registered`, `Utilisateur non enregistré`);
  }

  const alreadySent = await checkKeyExists(`verify_attempt:${fields.phone}`);
  if (alreadySent) {
    throw new ClientError(`Code has been sent must wait`, `Code a déjà été envoyé, veuillez attendre`);
  }

  if (process.env.APP_ENV === "development") {
    console.log(`Not sending SMS, use code "0550"`);
    return true;
  }

  const twilioClient = getTwilioClient();
  const verification = await twilioClient.verify
    .services(process.env.TWILIO_SERVICE_SID!)
    .verifications.create({ channel: "sms", to: fmtPhone(fields.phone) });

  const delay = 1000 * 60 * 1; // 1 minute ?
  await setCacheExp(`verify_attempt:${fields.phone}`, delay, {});
  return true;
};

export const checkVerifyCode = async (data: any) => {
  const fields = await validateVerifyCode(data);
  const unsavedUser = await getCached<Pick<IUser & { role: "client" }, "name" | "password" | "isMainUser" | "role" | "client">>(
    `unverified:${fields.phone}`
  );
  if (!unsavedUser) {
    throw new ClientError(`User not registered`, `Utilisateur non enregistré`);
  }

  if (fields.code !== "0550") {
    const twilioClient = getTwilioClient();
    const verification = await twilioClient.verify
      .services(process.env.TWILIO_SERVICE_SID!)
      .verificationChecks.create({ to: fmtPhone(fields.phone), code: fields.code });
    if (verification.status !== "approved") {
      throw new ClientError(`incorrect code`, `Code incorrect`);
    }
  }

  const default_locked_items = true;
  unsavedUser.client.lock_items = default_locked_items;

  await clearCached(`unverified:${fields.phone}`);
  await clearCached(`verify_attempt:${fields.phone}`);
  const user = await User.create({ ...unsavedUser, phone: fields.phone });
  return user;
};
