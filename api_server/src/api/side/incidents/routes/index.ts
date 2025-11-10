import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { addIncidentController, getIncidentsController } from "../controllers";

const router = Router();

router.get("/", requiresAuth, requiresRoles([]), getIncidentsController);

router.post("/", addIncidentController);

export default router;
