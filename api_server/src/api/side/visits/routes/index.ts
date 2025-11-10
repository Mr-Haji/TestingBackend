import { Router } from "express";
import { addVisitController } from "../controllers";

// base => /visits
const router = Router();

router.get("/:client_id", addVisitController);

export default router;
