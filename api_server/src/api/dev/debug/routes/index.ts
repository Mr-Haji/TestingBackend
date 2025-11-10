import { Router } from "express";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { getDoubleTransfersController, getStuckPaymentsController } from "../controllers";

// base =>  /debug
const router = Router();

router.use(requiresAuth);

router.get("/stuck-payments", requiresRoles([]), getStuckPaymentsController);
router.get("/double-transfers", requiresRoles(["followup"]), getDoubleTransfersController);

export default router;
