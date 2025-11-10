import { handler } from "@defs/request";
import { SystemEventService } from "../services";
import HttpSuccess from "@config/linked/http/HttpSuccess";
import { FilterQuery } from "mongoose";
import { ISystemEvent } from "@defs/systemEvent";

export const insertSystemEventController: handler = async (req, res) => {
  try {
    const event = await SystemEventService.insertSystemEvent(req.body);
    res.status(201).json({ data: event });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to insert system event" });
  }
};

export const getSystemEvents: handler = async (req, res) => {
  req.purpose = "Get System Events";
  const filter = (req.qFilter ?? {}) as FilterQuery<ISystemEvent>;
  const options = req.qOptions ?? {};
  const systemEvents = await SystemEventService.getSystemEvents(filter, options);
  const resp = new HttpSuccess({ data: systemEvents }, req.purpose);
  res.status(resp.status).json(resp.payload);
};

export const getSystemEventById: handler = async (req, res) => {
  const { id } = req.params;
  req.purpose = "Get System Event By ID";
  const systemEvent = await SystemEventService.getSystemEventById(id);
  if (!systemEvent) {
    return res.status(404).json({ success: false, data: { message: "System event not found" } });
  }
  const resp = new HttpSuccess({ data: systemEvent }, req.purpose);
  res.status(resp.status).json(resp.payload);
}; 