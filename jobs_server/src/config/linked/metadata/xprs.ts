import { requiresRoles, requiresAuth } from "@config/linked/utils";
import { Router } from "express";
import HttpSuccess from "../http/HttpSuccess";
import { requiresInternal } from "../utils";

const expressRouter = Router();

expressRouter.get("/", (req, res) => {
  res.send({ ok: true });
});

expressRouter.get("/about", (req, res) => {
  res.json({ mode: process.env.APP_ENV, version: process.env.VERSION, name: process.env.SERVER_NAME });
});

expressRouter.get("/version", (req, res) => {
  res.send(`Version: ${process.env.VERSION || "-"}`);
});

expressRouter.get("/env", requiresAuth, requiresRoles([]), (req, res) => {
  res.json(process.env);
});

expressRouter.get("/ping", requiresInternal, (req, res) => {
  res.json(new HttpSuccess({ data: "ok" }, "ping").payload);
});

export const expressMeta = expressRouter;
