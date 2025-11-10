import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { getOrdersController, getStickersController } from "../controllers";

// base => /print
const router = Router();
router.use(requiresAuth);

// read security vulnerability
router.post("/stickers", requiresRoles(["warehouse", "deliverer", "client","followup"]), getStickersController);
router.post("/orders", requiresRoles(["warehouse", "client","followup"]), getOrdersController);

export default router;
