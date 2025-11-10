import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { getPackagingTypesController } from "../controllers";

// transition other input routes here

// base => /input_options
const router = Router();
router.use(requiresAuth);

router.get("/packaging", requiresRoles(["warehouse", "followup"]), getPackagingTypesController);

export default router;
