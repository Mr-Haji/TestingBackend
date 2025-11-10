import { parseQueryParams } from "@config/linked/query";
import { requiresAuth } from "@config/linked/utils";
import { Router } from "express";
import {  updateRatingController } from "../controllers";

// base => /anything/:id/events
const router = Router({ mergeParams: true });
router.use(requiresAuth);
router.patch("/", updateRatingController);

export default router;