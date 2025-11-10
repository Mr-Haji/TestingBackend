import { usesTransaction } from "@config/utils/mongo";
import { injectQueryParams, parseQueryParams } from "@config/linked/query";
import { editCycleController, getCyclesController, getCyclesTotalController } from "@modulesA/cycles/controllers";
import { requiresRelatedCy } from "@modulesA/cycles/middleware/requiresRelatedCy";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";

// base => /clientCycles
const router = Router();
router.use(requiresAuth);

router.get(
  "/",
  requiresRoles(["payman"]),
  parseQueryParams,
  injectQueryParams({ "to.account": "client", _sort: "-to.client.bank.last_updated" }),
  getCyclesController
);

router.get(
  "/total",
  requiresRoles(["payman"]),
  parseQueryParams,
  injectQueryParams({ "to.account": "client", _sort: "-to.client.bank.last_updated" }),
  getCyclesTotalController
);

router.patch("/:id", requiresRoles(["payman", "warehouse"]), requiresRelatedCy, usesTransaction, editCycleController);

export default router;
