import { Router } from "express";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { insertSystemEventController, getSystemEvents, getSystemEventById } from "../controllers";
import { parseQueryParams } from "@config/linked/query";

const router = Router();
router.use(requiresAuth);

router.post("/", requiresAuth, parseQueryParams, insertSystemEventController);
router.get("/", requiresRoles([]), parseQueryParams, getSystemEvents);
router.get("/:id", requiresRoles([]), parseQueryParams, getSystemEventById);

export default router; 