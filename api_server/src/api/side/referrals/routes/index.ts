import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { getRefereeStatsController, getReferralsController } from "../controllers";

// base => /referrals
const router = Router();
router.use(requiresAuth);
router.use(requiresRoles(["client"], true));

router.get("/", getReferralsController);
router.get("/stats", getRefereeStatsController);

export default router;
