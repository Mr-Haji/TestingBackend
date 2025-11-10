import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { addAgentController, editAgentController, getAgentsController, getTenantDataController } from "../controllers";
import { parseQueryParams } from "@config/linked/query";

// base => /tenants
const router = Router();

router.get("/agents", requiresAuth, requiresRoles(["tenant"], true), getAgentsController);

router.post("/agents", requiresAuth, requiresRoles(["tenant"], true), addAgentController);

router.patch("/agents/:id", requiresAuth, requiresRoles(["tenant"], true), editAgentController);

router.get("/:id", parseQueryParams, getTenantDataController);

export default router;
