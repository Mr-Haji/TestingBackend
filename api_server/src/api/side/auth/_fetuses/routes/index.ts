import { Router } from "express";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { delFetusController, getFetusesController, verifyFetusController } from "../controllers";

const router = Router();
// base => /auth/fetuses

router.use(requiresAuth);
router.use(requiresRoles(["commercial"]));

router.get("/", getFetusesController);

router.patch("/:phone", verifyFetusController);
router.delete("/:phone", delFetusController);

export default router;
