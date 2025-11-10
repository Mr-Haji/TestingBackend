import { usesTransaction } from "@config/utils/mongo";
import { parseQueryParams } from "@config/linked/query";
import { requiresAccess, requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  getCyclesController,
  getCycleController,
  editCycleController,
  editPaymentController,
  addPaymentController,
  getMassController,
  editMassController,
  getPaymentsController,
  delPaymentController,
  getPdfCycleController,
  getHtmlCycleController,
  getCyclesTotalController,
} from "../controllers";
import { requiresRelatedCy } from "../middleware/requiresRelatedCy";
import { requiresOptionCy } from "../middleware/requiresOptionCy";
import { requiresRelatedPa } from "../middleware/requiresRelatedPa";

// base => /cycles
const router = Router();
router.use(requiresAuth);
router.use(requiresRoles(["client", "deliverer", "warehouse", "payman", "tenant"]));
router.use(requiresAccess("cycles"));

router.patch("/payments/:id", requiresRoles(["payman"]), usesTransaction, requiresRelatedPa, editPaymentController);

router.delete("/payments/:id", requiresRoles(["warehouse", "payman"]), requiresRelatedPa, delPaymentController);

router.post("/payments", requiresRoles(["warehouse", "payman"]), usesTransaction, addPaymentController);

router.get("/:id/payments", requiresRelatedCy, getPaymentsController);

router.get("/mass", requiresRoles(["payman"]), getMassController);

router.patch("/mass", requiresRoles(["payman"], true), editMassController);

router.get("/", parseQueryParams, getCyclesController);

router.get("/total", parseQueryParams, getCyclesTotalController);

router.get("/:id", requiresRelatedCy, getCycleController);

router.get("/:id/summary.pdf", requiresRelatedCy, getPdfCycleController);
router.get("/:id/summary.html", requiresRelatedCy, getHtmlCycleController);

router.patch("/:id", requiresRoles(["payman", "warehouse", "deliverer"]), requiresRelatedCy, usesTransaction, editCycleController);

export default router;
