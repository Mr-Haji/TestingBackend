import { requiresInternal } from "@config/linked/utils";
import { Router } from "express";
import { getPdfController } from "../controllers";

// base => /convert
const router = Router();
router.use(requiresInternal);

router.post("/pdf", getPdfController);

export default router;
