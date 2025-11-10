import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { getWarehouseOptionsController, getWarehousesController } from "../controllers";
import { parseQueryParams } from "@config/linked/query";

// base => /input_warehouses
const router = Router();
router.use(requiresAuth);
// router.use(requiresRoles(["warehouse", "followup"]));

router.get("/", parseQueryParams, getWarehousesController);

router.get("/options", requiresRoles(["followup"]), getWarehouseOptionsController);

export default router;
