import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { createAutoSmsController, delAutoSmsController, editAutoSmsController, getAutoSmsController } from "../controllers";
import { parseQueryParams } from "@config/linked/query";
import { requiresOwnerAuSms } from "../middleware/requiresOwnerAuSms";

// base => /auto_sms
const router = Router();
router.use(requiresAuth);
router.use(requiresRoles(["client"]));

router.get("/", parseQueryParams, getAutoSmsController);

router.post("/", createAutoSmsController);

router.patch("/:id", requiresOwnerAuSms, editAutoSmsController);

router.delete("/:id", delAutoSmsController);

export default router;
