import { parseQueryParams } from "@config/linked/query";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  addMemberController,
  editMemberController,
  getClientController,
  getClientsController,
  getClientsMainUserController,
  getMembersController,
} from "../controllers";
import { requiresMainUserCl } from "../middleware/requiresMainUserCl";

// base => /clients
const router = Router();
router.use(requiresAuth);

router.get("/", requiresRoles(["commercial", "followup"]), parseQueryParams, getClientsController);

router.get("/members", requiresRoles(["client"], true), requiresMainUserCl, getMembersController);

router.post("/members", requiresRoles(["client"], true), requiresMainUserCl, addMemberController);

router.patch("/members/:id", requiresRoles(["client"], true), requiresMainUserCl, editMemberController);

//This is getting by userId, shouldn't be here.
router.get("/:id", parseQueryParams, getClientController);

router.get("/:id/mainuser", parseQueryParams, getClientsMainUserController);

export default router;
