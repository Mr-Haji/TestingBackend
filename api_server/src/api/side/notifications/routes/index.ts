import { parseQueryParams } from "@config/linked/query";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { editNotificationsController, getNotificationsController } from "../controllers";

// base => /notifications
const router = Router();
router.use(requiresAuth);

router.get("/", parseQueryParams, getNotificationsController);

router.patch("/", editNotificationsController);

export default router;
