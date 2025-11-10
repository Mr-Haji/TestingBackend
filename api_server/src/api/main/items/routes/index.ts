import { usesTransaction } from "@config/utils/mongo";
import { parseQueryParams } from "@config/linked/query";
import { requiresAccess, requiresAuth, requiresRoles } from "@config/linked/utils";
import eventRoutes from "@modulesC/events/routes";
import { Router } from "express";
import {
  addItemsController,
  delItemController,
  editItemController,
  getItemController,
  getItemsController,
  getItemsCountController,
} from "../controllers";
import { requiresOwnerIT } from "../middleware/requiresOwnerIT";
import { requiresMainFollowupIT } from "../middleware/requiresMainFollowupIT";

// base => /items;
const router = Router();
router.use(requiresAuth);
router.use(requiresAccess("items"));

router.get("/", requiresRoles(["client", "warehouse", "deliverer", "followup"]), parseQueryParams, getItemsController);

router.get("/count", requiresRoles(["client", "warehouse", "deliverer","followup"]), getItemsCountController);

router.get("/:id", requiresRoles(["client", "warehouse", "deliverer", "followup"]), getItemController);

router.delete("/:id", requiresRoles(["client"]), requiresOwnerIT, delItemController);

router.post("/", requiresRoles(["client", "warehouse","followup"], true), usesTransaction, addItemsController);

router.patch(
  "/:id",
  requiresRoles(["deliverer", "warehouse", "followup"]),
  requiresMainFollowupIT,
  usesTransaction,
  editItemController
);

router.use("/:id/events", eventRoutes);

export default router;
