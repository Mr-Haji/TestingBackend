import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { getInvoicesController } from "../controllers";
import { requiresRelatedPa } from "@modulesA/cycles/middleware/requiresRelatedPa";
import { delPaymentController, editPaymentController } from "@modulesA/cycles/controllers";
import { usesTransaction } from "@config/utils/mongo";
import { parseQueryParams } from "@config/linked/query";

// base => /invoices
const router = Router();
router.use(requiresAuth);
router.use(requiresRoles(["payman", "warehouse"]));

router.get("/", parseQueryParams, getInvoicesController);

router.patch("/:id", requiresRoles(["payman"]), usesTransaction, requiresRelatedPa, editPaymentController);

router.delete("/:id", delPaymentController);

export default router;
