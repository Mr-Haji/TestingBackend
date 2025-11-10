import { parseQueryParams } from "@config/linked/query";
import { requiresAuth } from "@config/linked/utils";
import { Router } from "express";
import { getEventsController } from "../controllers";

// base => /anything/:id/events
const router = Router({ mergeParams: true });
router.use(requiresAuth);

router.get("/", parseQueryParams, getEventsController);

export default router;
