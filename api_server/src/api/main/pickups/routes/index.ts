import { usesTransaction } from "@config/utils/mongo";
import { requiresAccess, requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  addPickupController,
  delPickupController,
  editPickupController,
  getPickupController,
  getPickupsController,
} from "../controllers";
import { requiresOptionPi } from "../middleware/requiresOptionPi";
import { requiresRelatedPi } from "../middleware/requiresRelatedPi";
import messageRoutes from "@modulesC/messages/routes";
import eventRoutes from "@modulesC/events/routes";
import ratingRoutes from "@modulesC/rating/routes";
import { parseQueryParams } from "@config/linked/query";

// base => /pickups
const router = Router();
router.use(requiresAuth);
router.use(requiresRoles(["warehouse", "followup", "client", "deliverer"]));
router.use(requiresOptionPi);
router.use(requiresAccess("pickups"));

router.get("/", parseQueryParams, getPickupsController);
router.get("/:id", requiresRelatedPi, getPickupController);

router.post("/", requiresRoles(["warehouse", "client"], true), usesTransaction, addPickupController);

router.patch("/:id", requiresRelatedPi, usesTransaction, editPickupController);

router.delete("/:id", requiresRoles(["client"]), requiresRelatedPi, usesTransaction, delPickupController);

router.use("/:id/messages", requiresRelatedPi, messageRoutes);
router.use("/:id/events", requiresRelatedPi, eventRoutes);
router.use("/:id/rating", requiresRoles(["client"], true), requiresRelatedPi, ratingRoutes);
export default router;
