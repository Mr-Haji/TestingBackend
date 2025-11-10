import { usesTransaction } from "@config/utils/mongo";
import { requiresAccess, requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  addOrderController,
  delOrderController,
  editOrderController,
  editOrdersController,
  getExcelOrdersController,
  getFileOrdersController,
  getOrderController,
  getOrdersController,
  getOrderUpdatesController,
  getPrintableOrdersController,
  returnOrderItemsController,
  syncIntegrationOrdersController,
  trackOrderController,
  updateOrderRatingController,
  updateOrderTraceController,
} from "../controllers";
import { requiresOptionOr } from "../middleware/requiresOptionOr";
import { requiresRelatedOr } from "../middleware/requiresRelatedOr";
import messageRoutes from "@modulesC/messages/routes";
import eventRoutes from "@modulesC/events/routes";
import ratingRoutes from "@modulesC/rating/routes";
import { acceptExcelFile } from "@config/utils/file";
import { parseQueryParams } from "@config/linked/query";

// base => /orders
const router = Router();

// no login required
router.get("/track", trackOrderController);

router.use(requiresAuth);
router.use(requiresRoles(["client", "deliverer", "warehouse", "followup"]));
router.use(requiresOptionOr);
router.use(requiresAccess("orders"));

router.get("/", parseQueryParams, getOrdersController);
router.get("/file.xls", parseQueryParams, getExcelOrdersController);
router.get("/updates", requiresRoles(["client"]), getOrderUpdatesController);
router.get("/printable", requiresRoles(["client", "warehouse"]), parseQueryParams, getPrintableOrdersController);
router.get("/:id", requiresRelatedOr, parseQueryParams, getOrderController);

router.delete("/:id", requiresRoles(["client"]), requiresRelatedOr, usesTransaction, delOrderController);

router.post("/", requiresRoles(["client"], true), addOrderController);
router.post("/:id/trace", requiresRelatedOr, updateOrderTraceController);
router.patch("/:id", requiresRelatedOr, usesTransaction, editOrderController);

router.post("/:id/transfer_back", requiresRelatedOr, returnOrderItemsController);

router.post("/integration_sync", requiresRoles(["followup", "warehouse"]), syncIntegrationOrdersController);

router.post("/file", requiresRoles(["client"], true), acceptExcelFile, getFileOrdersController);

router.patch("/", requiresRoles(["deliverer"], true), editOrdersController);

router.use("/:id/messages", requiresRelatedOr, messageRoutes);
router.use("/:id/events", requiresRelatedOr, eventRoutes);
router.use("/:id/rating", requiresRoles(["client"], true), requiresRelatedOr, ratingRoutes);
export default router;
