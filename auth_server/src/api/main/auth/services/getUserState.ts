import ClientError from "../../../../config/linked/errors/ClientError";
import { ISession } from "@defs/session";
import { getSession, updateSession } from "../utils/session";
import { decrypt } from "../utils/encryption";
import ApiKey from "../../../../config/linked/models/ApiKey";
import { getReqUser } from "../utils/misc";
import { getFreshUserData, isOutdated, unmarkOutdated } from "../../../../config/utils/misc";

export const getUserState = async (
  session_id?: string,
  api_key?: string,
  info?: Partial<ISession["info"]>
): Promise<ISession["user"] | null> => {
  if (!session_id && !api_key) {
    throw new ClientError(`"session_id" or "api_key" query parameter missing`);
  }

  if (!info?.device || !info?.ip) {
    throw new ClientError(`"device" and "ip" query parameter missing`);
  }

  if (api_key) {
    const key = await ApiKey.findOne({ key: api_key }, "user").lean();
    if (!key) return null;
    const user = await getReqUser({ _id: key.user._id });
    return user || null;
  }

  if (session_id) {
    const sixHours = 1000 * 60 * 60 * 6;
    const session = await getSession(decrypt(session_id), sixHours);
    if (!session?.user) return null;

    const needsRefresh = await isOutdated(session.user._id);
    if (!needsRefresh) return session.user;

    const freshData = await getFreshUserData(session.user._id);
    await updateSession(session._id, new Date(session.timestamps.expires_at).getTime(), { ...session, user: freshData });
    await unmarkOutdated(session.user._id);

    // compare ip and device ?
    // if(info.ip !== session.info.ip && info.device !== session.info.device)

    return freshData;
  }

  return null;
};
