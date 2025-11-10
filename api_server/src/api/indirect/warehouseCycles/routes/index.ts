import { usesTransaction } from "@config/utils/mongo";
import { injectQueryParams, parseQueryParams } from "@config/linked/query";
import { editCycleController, getCyclesController, getCyclesTotalController } from "@modulesA/cycles/controllers";
import { requiresRelatedCy } from "@modulesA/cycles/middleware/requiresRelatedCy";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";

// base => /warehouseCycles
const router = Router();
router.use(requiresAuth);
router.use(requiresRoles(["payman"]));

router.get("/", parseQueryParams, injectQueryParams({ "from.account": "warehouse" }), getCyclesController);

router.get("/total", parseQueryParams, injectQueryParams({ "from.account": "warehouse" }), getCyclesTotalController);

router.patch("/:id", requiresRelatedCy, usesTransaction, editCycleController);

export default router;
