import { parseQueryParams } from "@config/linked/query";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { createAutoMessageController, deleteAutoMessageController, editAutoMessageController, getAutoMessageController, getAutoMessagesController } from "../controllers";


const router = Router();

router.use(requiresAuth);

router.get("/", requiresRoles([]), parseQueryParams, getAutoMessagesController);
router.post("/", requiresRoles([]), createAutoMessageController);
// router.get("/matching", getMatchinAutoMessagesController);
router.get("/:id", requiresRoles([]), getAutoMessageController);
router.patch("/:id", requiresRoles([]), editAutoMessageController);
router.delete("/:id", requiresRoles([]), deleteAutoMessageController);

export default router;
