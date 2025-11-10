import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { getSystemBalanceController } from "../controllers";

// base => /balance
const router = Router();
router.use(requiresAuth);
// router.use(requiresRoles(["client", "warehouse", "deliverer", "payman"]));

router.get("/system", requiresRoles(["payman"]), getSystemBalanceController);

export default router;
