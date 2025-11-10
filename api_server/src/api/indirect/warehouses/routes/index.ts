import { parseQueryParams } from "@config/linked/query";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { getWarehouseByCityController, getWarehouseController, getWarehousesController } from "../controllers";

// base => /warehouses
const router = Router();
router.use(requiresAuth);
// router.use(requiresRoles([]));

router.get("/", requiresRoles(["followup"]), parseQueryParams, getWarehousesController);
router.get("/:id", requiresRoles(["followup"]), parseQueryParams, getWarehouseController);
router.get("/cities/:city", requiresRoles(["client","followup"], false), getWarehouseByCityController);

// inject query params getUsers

export default router;
