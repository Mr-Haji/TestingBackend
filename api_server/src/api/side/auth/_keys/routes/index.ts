import { Router } from "express";
import { createKeyController, delKeyController, getKeysController } from "../controllers";

// base => /auth/keys
const router = Router();

router.get("/", getKeysController);

router.post("/", createKeyController);

router.delete("/:id", delKeyController);

export default router;
