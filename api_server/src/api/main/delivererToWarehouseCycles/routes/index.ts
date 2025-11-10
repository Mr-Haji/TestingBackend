import { parseQueryParams } from "@config/linked/query";
import { requiresAccess, requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  getCycleController,
  getCyclesController,
} from "../controllers";
import { requiresRelatedCy } from "../middleware/requiresRelatedCy";

// base => /cycles
const router = Router();
router.use(requiresAuth);
router.use(requiresAccess("cycles"));

router.get("/:id", requiresRoles(["warehouse"]), requiresRelatedCy, parseQueryParams, getCycleController);

router.get("/", requiresRoles(["warehouse"]), parseQueryParams, getCyclesController);

export default router;
