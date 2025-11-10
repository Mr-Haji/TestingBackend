import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { getClientsController } from "../controllers";
import { parseQueryParams } from "@config/linked/query";

// base => /input_clients
const router = Router();
router.use(requiresAuth);
// router.use(requiresRoles(["warehouse", "followup"]));

router.get("/", parseQueryParams, getClientsController);

export default router;
