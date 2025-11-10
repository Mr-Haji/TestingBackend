import { requiresAuth } from "@config/linked/utils";
import { Router } from "express";
import { getResultsController } from "../controllers";

// base => /search
const router = Router();
router.use(requiresAuth);

router.get("/general", getResultsController);
// router.get("/suggestions"); // ?

export default router;
