import { parseQueryParams } from "@config/linked/query";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { addMessageController, delMessageController, doneMessagesController, getMessagesController, seeMessagesController, thumbsMessageController } from "../controllers";

// base => /anything/:id/messages
const router = Router({ mergeParams: true });
router.use(requiresAuth);

router.post("/", addMessageController);
router.get("/", parseQueryParams, getMessagesController);
router.patch("/", seeMessagesController);
router.patch("/thumbs/:messageId",requiresRoles(["client"]), thumbsMessageController);
router.patch("/done",requiresRoles(["followup","warehouse"]), doneMessagesController);
router.delete("/:id_2", requiresRoles(["followup"]), delMessageController);

export default router;
