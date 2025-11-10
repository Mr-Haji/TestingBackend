import { usesTransaction } from "@config/utils/mongo";
import { parseQueryParams } from "@config/linked/query";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  addFeesController,
  delFeesController,
  editFeesController,
  getActivePacksController,
  getExcelFeesController,
  getExcelPublicFeesController,
  getFeeController,
  getFeesController,
  getJsonSheetController,
  getPublicFeesController,
} from "../controllers";

// base => /fees
const router = Router();

router.get("/public", getPublicFeesController);
router.get("/public/excel", getExcelPublicFeesController);

router.get("/sheet-to-json", requiresAuth, getJsonSheetController);
router.get("/:id/excel", requiresAuth, getExcelFeesController);

router.get("/", requiresAuth, parseQueryParams, getFeesController);
router.post("/", requiresAuth, requiresRoles([]), addFeesController);

router.get("/active-packs", requiresAuth, requiresRoles(["commercial"]), getActivePacksController);

router.get("/:id", requiresAuth, parseQueryParams, getFeeController);
router.patch("/:id", requiresAuth, requiresRoles([]), usesTransaction, editFeesController);
router.delete("/:id", requiresAuth, requiresRoles([]), delFeesController);

export default router;
