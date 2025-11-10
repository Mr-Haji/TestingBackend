import Visit from "@models/Visit";
import { Request } from "express";

export const addVisit = async (client_id: string, ip: string, headers: Request["headers"]) => {
  const { n, ok } = await Visit.updateOne(
    { client_id },
    {
      $set: { last_visit_ip: ip, last_visit_device: headers["user-agent"] },
      $inc: { visits: 1 },
    },
    { upsert: true }
  );
};
