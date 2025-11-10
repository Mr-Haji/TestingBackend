import { Router } from "express";
import {
  getVerifyCodeController,
  checkVerifyCodeController,
  registerController,
  getResetTokenController,
  resetPasswordController,
} from "../controllers";
import { requiresAuth, requiresGuest } from "@config/linked/utils";
import keysRoutes from "../_keys/routes";
import fetusRoutes from "../_fetuses/routes";
import { parseTenant } from "@config/linked/tenant";

// base => /auth
const router = Router();

// api keys
router.use("/keys", requiresAuth, keysRoutes);

// unsaved users;
router.use("/fetuses", fetusRoutes);

// public
router.post("/register", parseTenant, requiresGuest, registerController);
router.post("/get-verify", requiresGuest, getVerifyCodeController);
router.post("/check-verify", requiresGuest, checkVerifyCodeController);
router.post("/get-reset", requiresGuest, getResetTokenController);
router.post("/reset-password", requiresGuest, resetPasswordController);

export default router;
