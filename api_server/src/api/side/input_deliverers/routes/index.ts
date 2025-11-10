import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { getAsDelivererController } from "../controllers";

// base => /input_deliverers
const router = Router();
router.use(requiresAuth);

router.get("/options", requiresRoles(["warehouse", "followup"], true), getAsDelivererController);

export default router;
