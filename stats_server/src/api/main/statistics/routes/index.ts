import { Router } from "express";
import { requiresRoles } from "@config/linked/utils";
import { getDashboardStatisticsController } from "../controllers";
import { requiresAuth } from "@config/linked/utils";
import { parseQueryParams } from "../../../../config/linked/query";

//  base => /statistics
const router = Router();

router.use(requiresAuth);

router.get(
  "/dashboard",
  requiresRoles(["client", "warehouse", "deliverer", "followup", "commercial"]),
  parseQueryParams,
  getDashboardStatisticsController
);

export default router;
