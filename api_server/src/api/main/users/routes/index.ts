import { usesTransaction } from "@config/utils/mongo";
import { parseQueryParams } from "@config/linked/query";
import { requiresAccess, requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { editUserController, getUserController, getUsersController, addUserController } from "../controllers";
import { requiresOwnerU } from "../middleware/requiresOwnerU";

// base => /users
const router = Router();

router.use(requiresAuth);
router.use(requiresAccess("users"));

router.get("/", requiresRoles(["followup", "commercial"]), parseQueryParams, getUsersController);
router.post("/", requiresRoles(["warehouse", "commercial"]), addUserController);
router.get("/:id", requiresOwnerU, parseQueryParams, getUserController);
router.patch("/:id", requiresOwnerU, usesTransaction, editUserController);

export default router;
