import { parseQueryParams } from "@config/linked/query";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  getDeliverersController,
  getDelivererController,
  getDeliverersTotalCyclesController,
} from "../controllers";

// base => /deliverers
const router = Router();

router.use(requiresAuth);
router.use(requiresRoles(["warehouse"]));

router.get("/", parseQueryParams, getDeliverersController);
router.get("/total-cycles", parseQueryParams, getDeliverersTotalCyclesController);
router.get("/:id", parseQueryParams, getDelivererController);

export default router;
