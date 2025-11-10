import { usesTransaction } from "@config/utils/mongo";
import { parseQueryParams } from "@config/linked/query";
import { requiresAccess, requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { addPurgeController, editPurgeController, getPurgeController, getPurgesController, getSummaryController } from "../controllers";
import { requiresRelatedPu } from "../middleware/requiresRelatedPu";
import { requiresOptionPu } from "../middleware/requiresOptionPu";
import messageRoutes from "@modulesC/messages/routes";
import ratingRoutes from "@modulesC/rating/routes";

// base => /purges
const router = Router();
router.use(requiresAuth);
router.use(requiresRoles(["followup", "warehouse", "client", "deliverer"]));
router.use(requiresOptionPu);
router.use(requiresAccess("purges"));

router.get("/", parseQueryParams, getPurgesController);
router.get("/summary.html",parseQueryParams, getSummaryController);
router.get("/:id", requiresRelatedPu, getPurgeController);

router.patch("/:id", requiresRelatedPu, usesTransaction, editPurgeController);

router.use("/:id/messages", requiresRelatedPu, messageRoutes);
router.use("/:id/rating", requiresRoles(["client"], true), requiresRelatedPu, ratingRoutes);
router.post("/", requiresRoles(["warehouse", "client","followup"], true), usesTransaction, addPurgeController);

export default router;
