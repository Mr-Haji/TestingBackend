import PermissionError from "@linked/errors/PermissionError";
import { ACCESS_COOKIE } from "@linked/constants";
import { getStringCookie } from "@config/utils/misc";
import { reqUser, xSocket } from "@defs/request";
import { internalFetch } from "../../config/linked/utils";
// import { isRelatedCity } from "../streams/cities";
// import { isRelatedContainer } from "../streams/containers";
// import { isRelatedCycle } from "../streams/cycles";
// import { isRelatedFees } from "../streams/fees";
// import { isRelatedItem } from "../streams/items";
// import { isRelatedOrder } from "../streams/orders";
// import { isRelatedPickup } from "../streams/pickups";
// import { isRelatedProduct } from "../streams/products";
// import { isRelatedTransfer } from "../streams/transfers";
// import { isRelatedPurge } from "../streams/purges";
// import { isRelatedUser } from "../streams/users";

export const requiresSocketAuth = async (socket: xSocket, next: any) => {
  const access_cookie = getStringCookie(ACCESS_COOKIE, socket.handshake.headers.cookie);

  if (!access_cookie) {
    return next(new PermissionError("ss"));
  }

  const device = socket.request.headers["user-agent"] || "n";
  const ip = "ip";

  const { error, data } = await internalFetch(
    `http://${process.env.AUTH_SERVICE!}/auth/user?session_id=${encodeURIComponent(
      access_cookie
    )}&ip=${ip}&device=${encodeURIComponent(device)}`
  );

  if (error) {
    console.log(error);
    return next();
  }

  if (data) {
    socket.request.user = data;
    return next();
  }

  return next(new PermissionError("ss"));
};

export const isRelatedToDocument = async (collection: string, _id: string, user: reqUser) => {
  switch (collection) {
    case "containers":
      return true;
    // return await isRelatedContainer(_id, user);
    case "cycles":
      return true;
    // return await isRelatedCycle(_id, user);
    case "fees":
      return true;
    // return await isRelatedFees(_id, user);
    case "items":
      return true;
    // return await isRelatedItem(_id, user);
    case "orders":
      return true;
    // return await isRelatedOrder(_id, user);
    case "pickups":
      return true;
    // return await isRelatedPickup(_id, user);
    case "products":
      return true;
    // return await isRelatedProduct(_id, user);
    case "purges":
      return true;
    // return await isRelatedPurge(_id, user);
    case "transfers":
      return true;
    // return await isRelatedUser(_id, user);
    case "invoices":
      return true; // temporary solution
    case "clientCycles":
      return true; // temporary solution
    case "warehouseCycles":
      return true; // temporary solution
    case "deliverers":
      return true; // temporary solution
    case "warehouses":
      return true;
    case "clients":
      return true;
    default:
      throw new Error(`unexpected model: ${collection}. [crit]`);
  }
};
