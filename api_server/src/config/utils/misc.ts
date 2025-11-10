import { reqUser } from "@defs/request";
import Joi from "joi";
import { ClientSession, LeanDocument } from "mongoose";
import { customAlphabet } from "nanoid";
import { CLUSTER_SECRET_HEADER, COOKIE_LIFE, COUNTRY_CODE } from "../linked/constants";
import { IEvent } from "@defs/events";
import Event from "@models/Event";
import { IItem } from "@defs/item";
import { CycleClient, DocumentClient, ListDeliverer, ListProduct, ListWarehouse } from "@defs/utils";
import User from "@models/User";
import { hashString } from "@modulesB/auth/utils/encryption";
import { IMessage } from "@defs/message";
import ClientError from "@linked/errors/ClientError";
import Item from "@models/Item";
import Transfer from "@models/Transfer";
import Order from "@models/Order";
import { genString } from "../linked/utils";
import { CycleTenant } from "@defs/tenant";
export const __homedir = "/livo_data";

export const livoLogo =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAARAAAABQCAYAAADRJSrNAAAACXBIWXMAAC4jAAAuIwF4pT92AAAKAGlUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPD94cGFja2V0IGJlZ2luPSLvu78iIGlkPSJXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQiPz4gPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iQWRvYmUgWE1QIENvcmUgNS42LWMxNDUgNzkuMTYzNDk5LCAyMDE4LzA4LzEzLTE2OjQwOjIyICAgICAgICAiPiA8cmRmOlJERiB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPiA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0iIiB4bWxuczp4bXA9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC8iIHhtbG5zOnhtcE1NPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvbW0vIiB4bWxuczpzdEV2dD0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL3NUeXBlL1Jlc291cmNlRXZlbnQjIiB4bWxuczpwaG90b3Nob3A9Imh0dHA6Ly9ucy5hZG9iZS5jb20vcGhvdG9zaG9wLzEuMC8iIHhtbG5zOmRjPSJodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLyIgeG1wOkNyZWF0b3JUb29sPSJBZG9iZSBQaG90b3Nob3AgQ0MgMjAxOSAoTWFjaW50b3NoKSIgeG1wOkNyZWF0ZURhdGU9IjIwMjEtMDUtMjlUMTY6NTU6MTkrMDE6MDAiIHhtcDpNZXRhZGF0YURhdGU9IjIwMjEtMDUtMjlUMTY6NTU6MTkrMDE6MDAiIHhtcDpNb2RpZnlEYXRlPSIyMDIxLTA1LTI5VDE2OjU1OjE5KzAxOjAwIiB4bXBNTTpJbnN0YW5jZUlEPSJ4bXAuaWlkOjU2NDkxMWQyLWE3OTItNDZjYy05MGNmLTE3MDUzZjJkNTY4YSIgeG1wTU06RG9jdW1lbnRJRD0iYWRvYmU6ZG9jaWQ6cGhvdG9zaG9wOmIxMzM5ZGZlLTVkMWQtMjE0Mi1hZTY1LTc1YzY3MGFmMzcxMyIgeG1wTU06T3JpZ2luYWxEb2N1bWVudElEPSJ4bXAuZGlkOjY3NmEzNWEzLTlkNmItNDVkZi1iOTVmLTBjNGU5NmI4YzY4NCIgcGhvdG9zaG9wOkNvbG9yTW9kZT0iMyIgcGhvdG9zaG9wOklDQ1Byb2ZpbGU9InNSR0IgSUVDNjE5NjYtMi4xIiBkYzpmb3JtYXQ9ImltYWdlL3BuZyI+IDx4bXBNTTpIaXN0b3J5PiA8cmRmOlNlcT4gPHJkZjpsaSBzdEV2dDphY3Rpb249ImNyZWF0ZWQiIHN0RXZ0Omluc3RhbmNlSUQ9InhtcC5paWQ6Njc2YTM1YTMtOWQ2Yi00NWRmLWI5NWYtMGM0ZTk2YjhjNjg0IiBzdEV2dDp3aGVuPSIyMDIxLTA1LTI5VDE2OjU1OjE5KzAxOjAwIiBzdEV2dDpzb2Z0d2FyZUFnZW50PSJBZG9iZSBQaG90b3Nob3AgQ0MgMjAxOSAoTWFjaW50b3NoKSIvPiA8cmRmOmxpIHN0RXZ0OmFjdGlvbj0ic2F2ZWQiIHN0RXZ0Omluc3RhbmNlSUQ9InhtcC5paWQ6NTY0OTExZDItYTc5Mi00NmNjLTkwY2YtMTcwNTNmMmQ1NjhhIiBzdEV2dDp3aGVuPSIyMDIxLTA1LTI5VDE2OjU1OjE5KzAxOjAwIiBzdEV2dDpzb2Z0d2FyZUFnZW50PSJBZG9iZSBQaG90b3Nob3AgQ0MgMjAxOSAoTWFjaW50b3NoKSIgc3RFdnQ6Y2hhbmdlZD0iLyIvPiA8L3JkZjpTZXE+IDwveG1wTU06SGlzdG9yeT4gPHBob3Rvc2hvcDpEb2N1bWVudEFuY2VzdG9ycz4gPHJkZjpCYWc+IDxyZGY6bGk+MUU4NTFDNzU3QkI2RDgxODczMDI1QUEwM0Q1NkU0MjA8L3JkZjpsaT4gPHJkZjpsaT44MjYwMTk0QTAzMDM3NzJEMzVGOTI3NEQwNEJBMjgyQjwvcmRmOmxpPiA8cmRmOmxpPjg4RDE2QUMzNDFDODY3QjQxODVFRUJCQzkyMzlGRUI2PC9yZGY6bGk+IDxyZGY6bGk+QjRCN0EwMjZGMjZBRjNBRjZFOUU5RTMxNkNFQTFDRkE8L3JkZjpsaT4gPHJkZjpsaT5CQkFEQjUzQTBGNDBGQkY4NkJDNUUwN0JDNTA4MDEwRDwvcmRmOmxpPiA8cmRmOmxpPkJEODVGM0U2QkU0NEQxM0RDM0U1RjY4OTBBRTZFMkFCPC9yZGY6bGk+IDxyZGY6bGk+YWRvYmU6ZG9jaWQ6cGhvdG9zaG9wOjA4ZWZkMTk1LTNiMDktYmU0ZC05MzM3LTgwMmU4MTE0YTk3YTwvcmRmOmxpPiA8cmRmOmxpPmFkb2JlOmRvY2lkOnBob3Rvc2hvcDoxMDdkNTBjZC1hZGFhLTllNGYtYjFlYS01NjhhYjRiOTY3ZTU8L3JkZjpsaT4gPHJkZjpsaT5hZG9iZTpkb2NpZDpwaG90b3Nob3A6N2RkZjc2M2EtNjczMi1lZjQxLWFjNjYtYzBkNTE3MzU1ZjU1PC9yZGY6bGk+IDxyZGY6bGk+YWRvYmU6ZG9jaWQ6cGhvdG9zaG9wOjhmZWJhYTZkLTg5ZWYtZDM0Mi1iNTZhLWM0MmQwMjBkZGQxNzwvcmRmOmxpPiA8cmRmOmxpPmFkb2JlOmRvY2lkOnBob3Rvc2hvcDpmMTYzYTlhMC0xNzgyLWQ5NDItYTQ5MC1hN2I1ZDBhMTgxNmU8L3JkZjpsaT4gPHJkZjpsaT5hZG9iZTpkb2NpZDpwaG90b3Nob3A6ZjY3ZmZiOWMtZDRmMi1hNjRhLWI1YjItNDVmNjI3NWJkZjBkPC9yZGY6bGk+IDxyZGY6bGk+eG1wLmRpZDoyNzliM2ZkYy05MzEzLTRkYmItODFhOS02ZTgxNWJhZGZiOGU8L3JkZjpsaT4gPHJkZjpsaT54bXAuZGlkOjRiZDQzYmUyLTYzNmQtNGM0NS04ZmY1LTFmM2VjZDMyMGQ1OTwvcmRmOmxpPiA8cmRmOmxpPnhtcC5kaWQ6NjVlZTE4YjgtYmEwMC00OTkwLTk5ZjQtMWY2YmZhYWZhMmUxPC9yZGY6bGk+IDwvcmRmOkJhZz4gPC9waG90b3Nob3A6RG9jdW1lbnRBbmNlc3RvcnM+IDwvcmRmOkRlc2NyaXB0aW9uPiA8L3JkZjpSREY+IDwveDp4bXBtZXRhPiA8P3hwYWNrZXQgZW5kPSJyIj8+VR7yywAAHpxJREFUeNrtXQmYFdWVLhRcEBE3UIwKxjWTMGjQxKhJ6+gsJo5oUJMZF8z4uWeCMZlJJFIXRNmkn8u4TEZtrQLEFT5HBQFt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";

// /**
//  *
//  * @param {string} [prefix] - letters to prepend to generated string
//  * @param {number} [length] - length of string
//  * @returns
//  */
// export const genString = (prefix = "", length = 5) => {
//   const letters = "abcdefghijklmnopqrstuvwxyz";
//   const numbers = "012345689";
//   const lett = customAlphabet(letters, length);
//   const num = customAlphabet(numbers, length);
//   // if (prefix) prefix += "_";
//   // return prefix + lett() + "_" + num();
//   return prefix + lett() + num();
// };

export const getCookieOpts = (): any => {
  return {
    httpOnly: true,
    maxAge: COOKIE_LIFE,
    secure: ["production", "staging"].includes(process.env.APP_ENV!),
    domain: ["production", "staging"].includes(process.env.APP_ENV!) ? ".livo.ma" : undefined,
    sameSite: "None",
  };
};

export const phoneValidator = (value: any, helpers: Joi.CustomHelpers) => {
  if (COUNTRY_CODE !== "212") return value;
  // return value;
  if (!value) helpers.error("any.required");
  value = value.replace(/\s/g, "");
  if (!/^[0-9]{9,10}$/.test(value)) {
    return helpers.error("any.invalid");
  }
  if (value.length === 10 && value.startsWith("0")) return value;
  if (value.length === 9 && !value.startsWith("0")) return "0" + value;
  return helpers.error("any.invalid");
};

export const dateValidator = (value: any, helpers: Joi.CustomHelpers) => {
  if (value === "") return value;
  if (!value) return helpers.error("any.invalid");
  const [day, month, year] = value.split("/");
  const date = new Date(new Date().setFullYear(+year, +month - 1, +day));
  // @ts-ignore
  if (date == "Invalid Date") return helpers.error("any.invalid");

  const now = new Date();

  if (now > date) return helpers.error("any.invalid"); // too small

  return date;
};

export const productQuantityValidator = (value: { product_id: string; quantity: number }[], helpers: Joi.CustomHelpers) => {
  if (!value) return helpers.error("any.invalid");
  const sum = value.reduce((total, product) => product.quantity + total, 0);

  if (sum > 500) return helpers.error("any.invalid");

  return value;
};

export const ensureSession = (session?: ClientSession) => {
  if (session) return session;
  throw new Error(`Route misconfigured; missing .session`);
};

export const ensureUser = (user?: reqUser) => {
  if (user) return user;
  throw new Error(`Route misconfigure; missing .user`);
};

/**
 * Generates Random String
 * @param {number} length - Desired length
 */
export const randomString = (length: number = 10) => {
  const consonants = "bcdfghjklmnpqrstvwxyz";
  const vowels = "aeiou";
  const letters = vowels + consonants;

  let string = "";
  for (length; length > 0; length--) {
    let max = vowels.length - 1;
    if (length % 2 === 0) max += consonants.length;
    const index = Math.ceil(Math.random() * max);
    string += letters[index];
  }
  return string;
};

export const dotify = (obj: any): object => {
  const result: any = {};
  function recurse(obj: any, current?: string) {
    for (let key in obj) {
      const value = obj[key];
      const newKey = current ? current + "." + key : key;
      if (value && typeof value === "object" && !(value instanceof Date)) {
        recurse(value, newKey);
      } else {
        result[newKey] = value;
      }
    }
  }

  recurse(obj);
  return result;
};

export const createEvent = (user: reqUser, en: string, fr?: string, related?: IEvent["related"]): IEvent => {
  const data: Partial<IEvent> = {
    en,
    fr: fr || en,
    user: { _id: user._id, role: user.role, name: user.name },
    related,
  };
  return new Event(data);
};

export const computeProducts = (items: IItem[]): ListProduct[] => {
  const products: ListProduct[] = [];
  for (const item of items) {
    let index = products.findIndex(pr => pr.product._id === item.product._id);
    if (index === -1) {
      index =
        products.push({
          quantity: 0,
          product: {
            _id: item.product._id,
            name: item.product.name,
            image: item.product.image,
            refr: item.product.refr,
          },
        }) - 1;
    }
    products[index].quantity += 1;
  }
  return products;
};

let bot: reqUser | undefined;

export async function getSideEffectsBot() {
  bot ||= await User.findOne({ role: "bot" }).lean();
  bot ||= await User.create({
    role: "bot",
    name: "effects_bot",
    email: genString("botse") + "@gmail.com",
    password: await hashString(genString("", 20)),
    phone: "223334444",
  });

  return {
    _id: bot._id,
    name: bot.name,
    role: "bot",
    email: bot.email,
    phone: bot.phone,
    bot: {},
  } as reqUser;
}

export async function getCronBot() {
  const random_email = genString("botcr") + "@gmail.com";
  const random_password = genString("", 20);
  return await User.findOneAndUpdate(
    { role: "bot", name: "cron_bot" },
    {
      email: random_email,
      password: await hashString(random_password),
      phone: "11 11 11 11",
    },
    { upsert: true, new: true, lean: true }
  );
}

export const getDaysSince = (new_date: Date) => {
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor((Date.now() - new Date(new_date).getTime()) / oneDay);
};

export function getStringCookie(cname: string, cookies: string = "") {
  let name = cname + "=";
  let decodedCookie = decodeURIComponent(cookies);
  let ca = decodedCookie.split(";");
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) == " ") {
      c = c.substring(1);
    }
    if (c.indexOf(name) == 0) {
      return c.substring(name.length, c.length);
    }
  }
  return "";
}

type hasMessages = { messages: Array<IMessage | LeanDocument<IMessage>> };

// export const sortByAwaitingReply: <T extends hasMessages>(documents: T[], user_id: string, user_role: string) => T[] = (
//   documents,
//   user_id,
//   user_role
// ) => {
//   // last unseen message that isn't from client
//   function filterMessage(message: IMessage | LeanDocument<IMessage>) {
//     // if seen
//     if (message.seen.some(seen => seen.user._id === user_id)) return false;
//     // if from client and not client
//     if (message.user.role === "client" && user_role === "client") return false;
//     // if not from client and not client
//     if (message.user.role !== "client" && user_role !== "client") return false;

//     return true;
//   }
//   return documents.sort((a, b) => {
//     const a_last_message = a.messages.slice(-1).filter(filterMessage)[0];
//     const b_last_message = b.messages.slice(-1).filter(filterMessage)[0];

//     if (!a_last_message && !b_last_message) return 0;
//     if (a_last_message && !b_last_message) return -1;
//     if (!a_last_message && b_last_message) return 1;

//     return new Date(a_last_message.timestamps.created).getTime() - new Date(b_last_message.timestamps.created).getTime();
//   });
// };

export function escapeRegex(string: string) {
  return string.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
}

export const getDocumentClient = async (id_or_user: string | (reqUser & { role: "client" })): Promise<DocumentClient> => {
  if (typeof id_or_user === "object") {
    return {
      _id: id_or_user.client._id,
      brand: id_or_user.client.brand,
      user: { _id: id_or_user._id, name: id_or_user.name, phone: id_or_user.phone },
      pack: id_or_user.client.pack,
      upsell: id_or_user.client.upsell,
      lock_items: await User.exists({
        role: "client",
        "client._id": id_or_user.client._id,
        "client.lock_items": true,
      }),
      // assigned_commercial: id_or_user.client.assigned_commercial,
      // assigned_followup: id_or_user.client.assigned_followup,
    };
  }

  const user = await User.findOne({ role: "client", "client._id": id_or_user, isMainUser: true }, "").lean();

  if (!user) throw new ClientError(`client ${id_or_user} not found`, `client ${id_or_user} introuvable`);

  return {
    _id: user.client!._id,
    brand: user.client!.brand,
    user: { _id: user._id, name: user.name, phone: user.phone },
    pack: user.client!.pack,
    upsell: user.client!.upsell,
    lock_items: user.client!.lock_items,
    // assigned_commercial: user.client!.assigned_commercial,
    // assigned_followup: user.client!.assigned_followup,
  };
};

export const getCycleClient = async (id_or_user: string | (reqUser & { role: "client" })): Promise<CycleClient> => {
  if (typeof id_or_user === "object") {
    if (!id_or_user.client.bank) throw new ClientError(`Client ${id_or_user.client._id} requires bank information.`);

    return {
      _id: id_or_user.client._id,
      brand: id_or_user.client.brand,
      user: { _id: id_or_user._id, name: id_or_user.name, phone: id_or_user.phone },
      pack: id_or_user.client.pack,
      bank: id_or_user.client.bank,
    };
  }

  const user = await User.findOne({ role: "client", "client._id": id_or_user, isMainUser: true }).lean();

  if (!user) throw new ClientError(`client ${id_or_user} not found`, `client ${id_or_user} introuvable`);

  if (!user.client!.bank) throw new ClientError(`Client ${user.client!._id} requires bank information.`);

  return {
    _id: user.client!._id,
    brand: user.client!.brand,
    user: { _id: user._id, name: user.name, phone: user.phone },
    pack: user.client!.pack,
    bank: user.client!.bank,
  };
};

export const getCycleTenant = async (id_or_user: string | (reqUser & { role: "tenant" })): Promise<CycleTenant> => {
  if (typeof id_or_user === "object") {
    return {
      _id: id_or_user.tenant._id,
      domain: id_or_user.tenant.domain,
      user: { _id: id_or_user._id, name: id_or_user.name, phone: id_or_user.phone },
      bank: id_or_user.tenant.bank,
    };
  }

  const user = await User.findOne({ role: "tenant", "tenant._id": id_or_user }).lean();

  if (!user) throw new ClientError(`tenant ${id_or_user} not found`, `tenant ${id_or_user} introuvable`);

  return {
    _id: user.tenant!._id,
    domain: user.tenant!.domain,
    user: { _id: user._id, name: user.name, phone: user.phone },
    bank: user.tenant!.bank,
  };
};

export const getListDeliverer = async (id_or_user: string | (reqUser & { role: "deliverer" })): Promise<ListDeliverer> => {
  if (typeof id_or_user === "object") {
    return {
      _id: id_or_user._id,
      name: id_or_user.name,
      phone: id_or_user.phone,
      image: id_or_user.image,
      deliverer: {
        options: id_or_user.deliverer.options,
      },
    };
  }

  const user = await User.findOne({ _id: id_or_user, role: "deliverer" }, "name phone image deliverer.options").lean();

  if (!user) throw new ClientError(`deliverer ${id_or_user} not found`, `deliverer ${id_or_user} introuvable`);

  return {
    _id: user._id,
    name: user.name,
    phone: user.phone,
    image: user.image,
    deliverer: {
      options: user.deliverer!.options,
    },
  };
};

export const getListWarehouse = async (id_or_user: string | (reqUser & { role: "warehouse" })): Promise<ListWarehouse> => {
  if (typeof id_or_user === "object") {
    return {
      _id: id_or_user.warehouse._id,
      name: id_or_user.warehouse.name,
      main: id_or_user.warehouse.main,
      city: id_or_user.warehouse.city,
      working_cities: id_or_user.warehouse.working_cities,
      bank: id_or_user.warehouse.bank,
      options: id_or_user.warehouse.options,
      user: { _id: id_or_user._id, name: id_or_user.name, phone: id_or_user.phone },
    };
  }

  const user = await User.findOne(
    { "warehouse._id": id_or_user },
    "name phone warehouse._id warehouse.name warehouse.main warehouse.city warehouse.bank warehouse.working_cities warehouse.options"
  ).lean();

  if (!user) throw new ClientError(`warehouse ${id_or_user} not found`, `warehouse ${id_or_user} introuvable`);

  return {
    _id: user.warehouse!._id,
    name: user.warehouse!.name,
    main: user.warehouse!.main,
    city: user.warehouse!.city,
    working_cities: user.warehouse!.working_cities,
    bank: user.warehouse!.bank,
    options: user.warehouse!.options,
    user: { _id: user._id, name: user.name, phone: user.phone },
  };
};

export const getListMainWarehouse = async (): Promise<ListWarehouse> => {
  const user = await User.findOne(
    { "warehouse.main": true },
    "name phone warehouse._id warehouse.name warehouse.main warehouse.city warehouse.bank warehouse.working_cities warehouse.options"
  ).lean();

  if (!user) throw new ClientError(`main warehouse not found`, `warehouse principale introuvable`);

  return {
    _id: user.warehouse!._id,
    name: user.warehouse!.name,
    main: user.warehouse!.main,
    city: user.warehouse!.city,
    working_cities: user.warehouse!.working_cities,
    bank: user.warehouse!.bank,
    options: user.warehouse!.options,
    user: { _id: user._id, name: user.name, phone: user.phone },
  };
};

export const isID = (prefix: string, value?: string) => {
  if (!value) return false;
  // i suck at regex
  if (![8, 12].includes(value.length)) return false;
  if (!value.startsWith(prefix)) return false;
  // prefix+abc+123
  return true;
};

export const isPhone = (value?: string) => {
  if (!value) return false;
  return /^0\d{9}$/.test(value);
};

export const getDateFromWords = (words: string): Date | null => {
  switch (words) {
    case "today":
      return new Date(new Date().setHours(0, 0, 0, 0));
    case "last 3 days":
      return new Date(Date.now() - 1000 * 60 * 60 * 24 * 3);
    case "last 7 days":
      return new Date(Date.now() - 1000 * 60 * 60 * 24 * 7);
    case "last 30 days":
      return new Date(Date.now() - 1000 * 60 * 60 * 24 * 30);
    default:
      console.log(`unhandled date word ${words}`);
      return null;
  }
};

export const getTimestampKey = (model: string, status?: string, fallback = "date"): string => {
  if (!["orders", "transfers", "pickups", "invoices", "cycles"].includes(model)) return fallback;

  switch (status) {
    case "draft":
      return "created";
    case "pending":
      return "requested";
    case "problem":
      return "interrupted";
    case "in progress":
      return "started";
    case "active-low":
      return "started";
    case "active-ready":
      return "started";
    case "paid-justified":
      return "paid";
    case "paid-unjustified":
      return "paid";
    case "active":
      if (model === "cycles") return "started";
      return fallback;
    case "sent":
      if (model === "cycles") return "sent";
      return fallback;
    case "paid":
      if (model === "cycles") return "paid";
      return fallback;
    default:
      return "created";
  }
};

// export const getCityWarehouse = async (city: string): Promise<ListWarehouse> => {
//   const user = await User.findOne(
//     {
//       role: "warehouse",
//       "warehouse.working_cities": city,
//     },
//     "name phone warehouse.name warehouse._id warehouse.city warehouse.bank warehouse.working_cities warehouse.main warehouse.options"
//   ).lean();

//   if (!user) throw new ClientError(`warehouse in ${city} not found`, `warehouse dans ${city} introuvable`);

//   return {
//     _id: user.warehouse!._id,
//     name: user.warehouse!.name,
//     main: user.warehouse!.main,
//     city: user.warehouse!.city,
//     working_cities: user.warehouse!.working_cities,
//     bank: user.warehouse!.bank,
//     options: user.warehouse!.options,
//     user: { _id: user._id, name: user.name, phone: user.phone },
//   };
// };

export const getCityWarehouses = async (city: string): Promise<ListWarehouse[]> => {
  const users = await User.find(
    {
      role: "warehouse",
      "warehouse.working_cities": city,
      $and: [{ "warehouse.dispatching.active": { $ne: false } }],
    },
    "name phone warehouse.name warehouse._id warehouse.city warehouse.bank warehouse.working_cities warehouse.main warehouse.options"
  ).lean();

  if (users.length === 0) throw new ClientError(`warehouse in ${city} not found`, `warehouse dans ${city} introuvable`);

  return users.map(user => ({
    _id: user.warehouse!._id,
    name: user.warehouse!.name,
    main: user.warehouse!.main,
    city: user.warehouse!.city,
    working_cities: user.warehouse!.working_cities,
    bank: user.warehouse!.bank,
    options: user.warehouse!.options,
    user: { _id: user._id, name: user.name, phone: user.phone },
  }));
};

export const getCityWarehouseID = async (city: string): Promise<string> => {
  const user = await User.findOne(
    {
      role: "warehouse",
      "warehouse.working_cities": city,
    },
    "warehouse._id"
  ).lean();

  if (!user?.warehouse) throw new ClientError(`warehouse in ${city} not found`, `warehouse dans ${city} introuvable`);

  return user.warehouse._id;
};
// export async function updateTransferReserved(transfer_id: string, session: ClientSession) {
//   const newlyReserved = await Item.find({ "reserved_transfer._id": transfer_id }, "product._id", { session }).lean();

//   const { n, nModified, ok } = await Transfer.updateOne(
//     { _id: transfer_id },
//     { $set: { reserved_items: newlyReserved.map(it => ({ _id: it._id, product: { _id: it.product._id } })) } },
//     { session }
//   );

//   // if (!ok) throw new Error(`failed to update transfer reserved_items`);
//   // if (n !== 1) throw new Error(`failed to update transfer reserved_items`);
//   // if (nModified !== 1) throw new Error(`failed to update transfer reserved_items`);
// }

// export async function updateOrderReserved(order_id: string, session: ClientSession) {
//   const newlyReserved = await Item.find({ "reserved_order._id": order_id }, "product._id", { session }).lean();

//   const { n, nModified, ok } = await Order.updateOne(
//     { _id: order_id },
//     { $set: { reserved_items: newlyReserved.map(it => ({ _id: it._id, product: { _id: it.product._id } })) } },
//     { session }
//   );

// if (!ok) throw new Error(`failed to update order reserved_items`);
// if (n !== 1) throw new Error(`failed to update order reserved_items`);
// if (nModified !== 1) throw new Error(`failed to update order reserved_items`);
// }

export async function getFollowupClients(user_id: string) {
  const users = await User.find(
    { role: "client", isMainUser: true, "client.assigned_followup._id": user_id },
    "client._id"
  ).lean();

  return users.map(us => us.client!._id);
}

export function parseJSON(data: any) {
  try {
    return JSON.parse(data);
  } catch (err) {
    return {};
  }
}

export function getRandomIndex(length: number): number {
  return Math.floor(Math.random() * length);
}

export function formatDate(date: Date) {
  let month = "" + (date.getMonth() + 1);
  let day = "" + date.getDate();
  let year = "" + date.getFullYear();

  if (day.length === 1) day = "0" + day;
  if (month.length === 1) month = "0" + month;

  return [day, month, year].join("/");
}
