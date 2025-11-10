import { customAlphabet } from "nanoid";
import { ACCESS_COOKIE, CLUSTER_SECRET_HEADER, PORT, TLS_PORT } from "./constants";
import fetch from "isomorphic-fetch";
import PermissionError from "@linked/errors/PermissionError";
import { handler, xRequest } from "@defs/request";
import { NextFunction, Request, Response } from "express";
import { IUser } from "./types/user";
import User from "./models/User";
import assert from "assert";
import { IClient } from "./types/client";

/**
 *
 * @param {string} [prefix] - letters to prepend to generated string
 * @param {number} [length] - length of string
 * @returns
 */
export const genString = (prefix = "", length = 5) => {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "012345689";
  const lett = customAlphabet(letters, length);
  const num = customAlphabet(numbers, length);
  // if (prefix) prefix += "_";
  // return prefix + lett() + "_" + num();
  return prefix + lett() + num();
};

export const genJdenticon = async (value: string, use: string): Promise<string> => {
  const folder = imageFolderMap[use];
  if (!folder) throw new Error(`invalid folder map ${use}`);

  const public_id = `${process.env.APP_ENV}/${folder}/img-auto-${value}-${Date.now()}`;

  const { error } = await internalFetch(`http://${process.env.IMAGE_SERVICE!}:8080/media/jdenticon`, {
    method: "POST",
    body: { value, public_id },
  });

  if (error) throw error;

  return public_id;
};

export const internalFetch = async (
  uri: string,
  config?: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    headers?: { [key: string]: string };
    body?: object | string;
  },
  retryIfRefused?: boolean,
  maxRetries = 3
): Promise<{ error?: Error; data?: any }> => {
  config ??= {};
  config.method ??= "GET";
  config.headers ??= {};
  config.headers[CLUSTER_SECRET_HEADER] = process.env.CLUSTER_SECRET!;
  if (config.body) {
    config.headers["Content-Type"] = "application/json";
    if (typeof config.body !== "string") {
      config.body = JSON.stringify(config.body);
    }
  }

  const startTime = Date.now();

  try {
    const resp = await fetch(uri, config as any);
    const { success, data } = (await resp.json()) as any;
    //
    console.log(`DEBUG: internalFetch took ${(Date.now() - startTime) / 1000}s to ${uri}, method ${config?.method || "GET"}`);
    if (!success) return { error: data.error };
    if (!data.data) return { error: new Error(`malformed data response: ${JSON.stringify(data)}`) };
    return data;
  } catch (error) {
    if (!retryIfRefused || maxRetries === 0) return { error: error as Error };
    console.log("DEBUG: internal fetch failed, retrying. retries left: ", maxRetries - 1);
    console.log(`DEBUG: internalFetch took ${(Date.now() - startTime) / 1000}s to ${uri}, method ${config?.method || "GET"}`);
    await wait(4000);
    return internalFetch(uri, config, true, maxRetries - 1);
  }
};

export const imageFolderMap: { [key: string]: string } = {
  gov: "government_images",
  prod: "product_images",
  user: "profile_images",
  brand: "brand_images",
  msg: "message_images",
  msg_audio: "message_audios",
};

const getFmtDate = () => {
  return new Date().toLocaleString("en-US", { timeZone: "Africa/Casablanca" }).replace(",", ""); // 8/19/2020 9:29:51 AM
};

export const getFmtTimeline = (status: string) => {
  return status + " - " + getFmtDate();
};

export const getCorsOrigin = () => {
  if (process.env.APP_ENV === "production") return ["https://my.livo.ma", "https://livo.ma", "https://allokarima.netlify.app"];
  if (process.env.APP_ENV === "staging") return ["https://staging.livo.ma", "http://localhost:3000"];
  if (process.env.APP_ENV === "testing") return ["https://testing.livo.ma"];
  return ["http://localhost:3000"];
};

export const getCorsOptions = () => {
  const allowlist = getCorsOrigin();
  return function (req: Request, callback: (err: Error | null, options: { [key: string]: any }) => void) {
    var corsOptions;
    if (allowlist.indexOf(req.header("Origin") + "") !== -1) {
      corsOptions = { origin: true, credentials: true };
    } else {
      // only way to make tenant domains work for now
      corsOptions = { origin: true, credentials: true };
      // corsOptions = { origin: false };
    }
    callback(null, corsOptions);
  };
};

export async function startupLogs() {
  console.log("\nServer started. ");
  if (!["1", "true", "yes"].includes(process.env.USE_TLS + "")) {
    console.log(`HTTP PORT ${process.env.BIND_PORT || "-"}:${PORT}`);
  } else {
    console.log(`HTTPS PORT ${process.env.BIND_PORT || "-"}:${TLS_PORT}`);
  }
  console.log(`NAME: ${process.env.SERVER_NAME} `);
  console.log(`APP_ENV: ${process.env.APP_ENV}`);
  console.log(`NODE_ENV: ${process.env.NODE_ENV}`);
  console.log(`VERSION: ${process.env.VERSION}`);
}

export const requiresInternal: handler = (req, res, next) => {
  req.purpose = "Ensure Request is Internal";
  const header_cluster_secret = req.headers[CLUSTER_SECRET_HEADER];

  if (header_cluster_secret === process.env.CLUSTER_SECRET) return next();

  throw new PermissionError("Not allowed");
};

export async function wait(ms = 2000) {
  return new Promise((resolve, reject) => {
    setTimeout(() => resolve(true), ms);
  });
}

export const checkRemoteAuth: handler = async (req, res, next) => {
  req.purpose = "Verify User Access";
  const session_id = req.cookies[ACCESS_COOKIE];
  const api_key = req.headers["authorization"]?.split(" ")?.[1]; // format: Bearer xasdasd
  let authString = "";

  if (api_key) {
    authString = `api_key=${encodeURIComponent(api_key)}`;
  } else if (session_id) {
    authString = `session_id=${encodeURIComponent(session_id)}`;
  } else {
    return next();
  }

  const device = req.headers["user-agent"] || "n";
  const ip = req.ip;

  const { error, data } = await internalFetch(
    `http://${process.env.AUTH_SERVICE!}/auth/user?${authString}&ip=${ip}&device=${encodeURIComponent(device)}`
  );

  if (error) {
    console.log(error);
    return next();
  }

  if (data) {
    req.user = data;
    return next();
  }

  return next();
};
export const requiresRoles = (roles: IUser["role"][], strict?: boolean) => {
  /**
   * @param {import("../../../_rest/types/request").xRequest} req
   * @param {Response} res
   * @param {NextFunction} next
   */
  function middleware(req: xRequest, res: Response, next: NextFunction) {
    req.purpose = "Access Resource";
    if (!strict) roles.push("admin");
    if (roles.includes(req.user!.role)) return next();
    throw new PermissionError("Access unauthorized");
  }

  return middleware;
};

export const requiresAuth: handler = (req, res, next) => {
  req.purpose = "Ensure user is authenticated";
  if (req.user) return next();
  throw new PermissionError("Access unauthorized");
};

export const requiresGuest: handler = (req, res, next) => {
  req.purpose = "Ensure Not Logged In";
  if (!req.user) return next();
  // must be logged out
  throw new PermissionError("Already logged in");
};

export const requiresAccess = (page: string) => {
  /**
   * @param {import("../../../_rest/types/request").xRequest} req
   * @param {Response} res
   * @param {NextFunction} next
   */
  function middleware(req: xRequest, res: Response, next: NextFunction) {
    req.purpose = "Access Resource";
    if (req.user!.access_restrictions?.pages?.includes(page)) throw new PermissionError("Access unauthorized");
    return next();
  }

  return middleware;
};

export const getClientPack = async (client_id: string) => {
  const user = await User.findOne({ role: "client", "client._id": client_id, isMainUser: true }, "client.pack role").lean();
  assert(user?.role === "client");

  return user.client.pack;
};

export const getClient = async (client_id: string) => {
  const user = await User.findOne(
    { role: "client", "client._id": client_id, isMainUser: true },
    "client._id client.date_created client.pack role client.referrer_client client.tenant client.brand"
  ).lean();
  assert(user?.role === "client");

  return user.client as Pick<IClient, "_id" | "date_created" | "pack" | "referrer_client" | "tenant" | "brand">;
};

const getDurationInMilliseconds = (start: [number, number]) => {
  const NS_PER_SEC = 1e9;
  const NS_TO_MS = 1e6;
  const diff = process.hrtime(start);

  return (diff[0] * NS_PER_SEC + diff[1]) / NS_TO_MS;
};

export const trackRequestTime: handler = async (req, res, next) => {
  req.purpose = "Track Request Duration";
  const start = process.hrtime();

  res.on("finish", () => {
    const durationInMilliseconds = getDurationInMilliseconds(start);
    console.log(`${req.method} ${req.originalUrl} [FINISHED] ${Math.round(durationInMilliseconds).toLocaleString()} ms`);
  });

  res.on("close", () => {
    const durationInMilliseconds = getDurationInMilliseconds(start);
    console.log(`${req.method} ${req.originalUrl} [CLOSED] ${Math.round(durationInMilliseconds).toLocaleString()} ms`);
  });

  return next();
};
