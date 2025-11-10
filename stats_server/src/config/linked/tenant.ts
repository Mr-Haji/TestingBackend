import { handler, xRequest } from "@defs/request";
import { NextFunction, Response } from "express";
import PermissionError from "./errors/PermissionError";
import Tenant from "@models/Tenant";
import { FilterQuery } from "mongoose";
import { ITenant } from "@defs/tenant";
import User from "@models/User";

// const defaultTenants = ["livo", "api"];

export const parseTenant: handler = async (req, res, next) => {
  const tenantQuery: Array<FilterQuery<ITenant>> = [];
  if (req.headers.tenant_id) {
    tenantQuery.push({ "tenant._id": req.headers.tenant_id });
  }

  const origin = req.headers.origin || req.headers.referer;
  // there is an origin that's not livo or localhost;
  if (
    origin &&
    !origin.includes("localhost") &&
    !origin.includes("my.livo.ma") &&
    !origin.includes("app.livo.ma") &&
    !origin.includes("staging.livo.ma")
  ) {
    tenantQuery.push({ "tenant.domain": new URL(origin).hostname });
  }
  if (tenantQuery.length > 0) {
    const user = await User.findOne({ $or: tenantQuery }, "tenant._id tenant.domain tenant.pack").lean();
    if (user?.tenant) {
      req.tenant = { _id: user.tenant._id, domain: user.tenant.domain, pack: user.tenant.pack };
    }
  }

  return next();
};

// export const requiresTenants = (ids: string[]) => {
//   /**
//    * @param {import("../../../_rest/types/request").xRequest} req
//    * @param {Response} res
//    * @param {NextFunction} next
//    */
//   function middleware(req: xRequest, res: Response, next: NextFunction) {
//     req.purpose = "Access Resource";

//     if (req.tenant && ids.includes(req.tenant._id)) return next();

//     throw new PermissionError("Access unauthorized");
//   }

//   return middleware;
// };
