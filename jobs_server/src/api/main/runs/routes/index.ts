import { parseQueryParams } from "@config/linked/query";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { getRunController, getRunsController, triggerRunController } from "../controllers";

// base => /runs
const router = Router();
router.use(requiresAuth);

router.get("/", requiresRoles([]), parseQueryParams, getRunsController);
router.get("/:id", requiresRoles([]), getRunController);
router.post("/:job_name", requiresRoles(["warehouse"]), triggerRunController);

export default router;
