import { Router } from "express";
import { requiresInternal, requiresRoles } from "@config/linked/utils";
import {
  endAllSessionsController,
  endSessionsController,
  getStateController,
  getUserStateController,
  loginController,
  logoutController,
} from "../controllers";
import { requiresAuth } from "@config/linked/utils";
import { parseTenant } from "@config/linked/tenant";

//  base => /auth
const router = Router();

// public login
router.post("/login", parseTenant, loginController);

// public get state
router.get("/state", requiresAuth, getStateController);

// public logout
router.post("/logout", requiresAuth, logoutController);

// internal get user
router.get("/user", requiresInternal, getUserStateController);

// force logout
router.post("/end-sessions", requiresInternal, endSessionsController);

// force all logout
router.post("/end-all-sessions", requiresAuth, requiresRoles([]), endAllSessionsController);

export default router;
