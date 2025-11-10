import { usesTransaction } from "@config/utils/mongo";
import { requiresAccess, requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  addTransferController,
  getTransferController,
  getTransfersController,
  editTransferController,
  delTransferController,
} from "../controllers";
import { requiresRelatedTr } from "../middleware/requiresRelatedTr";
import messageRoutes from "@modulesC/messages/routes";
import eventRoutes from "@modulesC/events/routes";
import { parseQueryParams } from "@config/linked/query";
import { requiresOptionTr } from "../middleware/requiresOptionTr";

// base => /transfers;
const router = Router();
router.use(requiresAuth);
router.use(requiresRoles(["client", "warehouse", "followup"]));
router.use(requiresOptionTr);
router.use(requiresAccess("transfers"));

router.get("/", parseQueryParams, getTransfersController);
router.get("/:id", requiresRelatedTr, getTransferController);
router.patch("/:id", requiresRelatedTr, usesTransaction, editTransferController);
router.post("/", requiresRoles(["client", "warehouse"], true), usesTransaction, addTransferController);

router.delete("/:id", requiresRoles(["client"]), requiresRelatedTr, usesTransaction, delTransferController);

router.use("/:id/messages", requiresRelatedTr, messageRoutes);
router.use("/:id/events", requiresRelatedTr, eventRoutes);

export default router;
