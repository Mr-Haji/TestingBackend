import { requiresAccess, requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import { createTicketController, editTicketController, getTicketController, getTicketsController } from "../controllers";
import { requiresRelatedTi } from "../middleware/requiresRelatedTi";
import messageRoutes from "@modulesC/messages/routes";
import eventRoutes from "@modulesC/events/routes";
import ratingRoutes from "@modulesC/rating/routes";
import { parseQueryParams } from "@config/linked/query";

// base => /tickets;
const router = Router();
router.use(requiresAuth);
router.use(requiresRoles(["client", "followup"]));
router.use(requiresAccess("tickets"));

router.get("/", parseQueryParams, getTicketsController);
router.get("/:id", requiresRelatedTi, getTicketController);
router.patch("/:id", requiresRelatedTi, editTicketController);
router.post("/", requiresRoles(["client"], true), createTicketController);

router.use("/:id/messages", requiresRelatedTi, messageRoutes);
router.use("/:id/events", requiresRelatedTi, eventRoutes);
router.use("/:id/rating", requiresRoles(["client"], true), requiresRelatedTi, ratingRoutes);
export default router;
