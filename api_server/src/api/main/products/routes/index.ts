import { usesTransaction } from "@config/utils/mongo";
import { parseQueryParams } from "@config/linked/query";
import { requiresAccess, requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  getProductsController,
  getProductController,
  editProductController,
  delProductController,
  addProductController,
  getInputProductsController,
} from "../controllers";
import { requiresOwnerPr } from "../middleware/requiresOwnerPr";

// base => /products
const router = Router();
router.use(requiresAuth);
router.use(requiresAccess("products"));

router.get("/", requiresRoles(["followup", "warehouse", "deliverer", "client"]), parseQueryParams, getProductsController);

router.get("/input", requiresRoles(["client", "warehouse", "followup"]), getInputProductsController);

router.get("/:id", requiresRoles(["followup", "warehouse", "deliverer", "client"]), getProductController);

router.patch("/:id", requiresRoles(["client"]), requiresOwnerPr, usesTransaction, editProductController);

router.delete("/:id", requiresRoles(["client"]), requiresOwnerPr, usesTransaction, delProductController);

router.post("/", requiresRoles(["client"], true), addProductController);

export default router;
