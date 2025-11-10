import ClientError from "../../../../config/linked/errors/ClientError";
import PermissionError from "../../../../config/linked/errors/PermissionError";
import User from "../../../../config/linked/models/User";
import { validateLogin } from "../validation/login";
import { ISession } from "../../../../config/linked/types/session";
import { reqTenant, reqUser } from "../../../../config/linked/types/request";
import assert from "assert";
import { compareHash, encrypt } from "../utils/encryption";
import { createSession } from "../utils/session";

export const login = async (data: any, info: ISession["info"], reqUser?: reqUser, tenant?: reqTenant) => {
  const isFather =
    ["commercial", "warehouse", "admin", "tenant"].includes(reqUser?.role ?? "") ||
    (reqUser?.role === "client" && reqUser.isMainUser);

  if (!!reqUser && !isFather) {
    throw new PermissionError("Reload Required");
  }

  const fields = await validateLogin(data, isFather);
  const filter = fields.phone ? { phone: new RegExp(fields.phone) } : { email: new RegExp(fields.email!, "i") };

  const user = await User.findOne(
    filter,
    "name email phone role password image client deliverer warehouse payman followup admin tenant commercial active identity_verified isMainUser team_options access_restrictions additionalPhone"
  ).lean();

  if (!user) {
    // credentials do not match
    throw new ClientError("user does not exist", "utilisateur introuvable");
  }

  // if this is a client tenant trying to login through another site
  if (user.role === "client" && tenant?._id !== user.client.tenant?._id) {
    if (!isFather) {
      throw new ClientError("user not registered on this domain", "utilisateur pas enregistré sur ce domaine");
    }
  }

  if (isFather) {
    assert(!!reqUser);
    if (reqUser.role === "client") {
      if (user.role !== "client" || user.client?._id !== reqUser.client._id) {
        throw new ClientError(`Cannot login to account`, `Impossible de se connecter à ce compte`);
      }
    }

    if (reqUser.role === "warehouse") {
      if (user.deliverer?.warehouse._id !== reqUser.warehouse._id) {
        throw new ClientError(`Cannot login to account`, `Impossible de se connecter à ce compte`);
      }
    }

    if (reqUser.role === "commercial") {
      if (user.role !== "client") {
        throw new ClientError(`Cannot login to account`, `Impossible de se connecter à ce compte`);
      }
    }
    if (reqUser.role === "admin") {
      if (user.role === "admin" && !reqUser.isMainUser) {
        throw new ClientError(`Cannot login to account`, `Impossible de se connecter à ce compte`);
      }
    }

    if (reqUser.role === "tenant") {
      if (
        (user.role === "followup" && user.followup.tenant?._id === reqUser.tenant._id) ||
        (user.role === "commercial" && user.commercial.tenant?._id === reqUser.tenant._id)
      ) {
      } else {
        throw new ClientError(`Cannot login to account`, `Impossible de se connecter à ce compte`);
      }
    }
  } else {
    if (!(await compareHash(fields.password, user.password))) {
      // credentials do not match
      throw new ClientError("credentials do not match", "les identifiants ne correspondent pas");
    }
    if (!user.active) {
      // Account is not active
      throw new ClientError("account not active", "compte non actif");
    }
  }

  if (user.role === "warehouse") {
    // @ts-ignore
    user.warehouse.fees = undefined;
  }

  // @ts-ignore
  const userData: ISession["user"] = {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    image: user.image,
    role: user.role,
    identity_verified: user.identity_verified,
    isMainUser: !!user.isMainUser,
    team_options: user.team_options,
    // @ts-ignore
    [user.role]: user[user.role],
    access_restrictions: user.access_restrictions,
    additionalPhone: user.additionalPhone,
  };

  const session_id = await createSession({
    user: userData,
    info,
  });

  return {
    session_id: encrypt(session_id),
    user: userData,
  };
};
