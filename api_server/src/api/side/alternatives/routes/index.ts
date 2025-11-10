import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { usesTransaction } from "../../../../config/utils/mongo";
import {
  bulkStartOrdersController,
  checkNeedsPickupController,
  packChangeController,
  quickDeliverController,
} from "../controllers";

// base => /alternatives
const router = Router();
router.use(requiresAuth);

router.patch("/deliver/:id", requiresRoles(["warehouse"]), quickDeliverController);

router.post("/pack-migrate", requiresRoles(["commercial"]), usesTransaction, packChangeController);

router.post("/bulk-start-orders", requiresRoles(["deliverer"], true), bulkStartOrdersController);

router.get("/needs-pickup", requiresRoles(["client"], true), checkNeedsPickupController);

export default router;
