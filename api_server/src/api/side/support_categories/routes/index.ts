import { parseQueryParams } from "@config/linked/query";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  createSupportCategoryController,
  deleteSupportCategoryController,
  editSupportCategoryController,
  getMatchingSupportCategoriesController,
  getSupportCaetgoriesController,
  getSupportCategoryController,
} from "../controllers";

// base => /banners
const router = Router();

router.use(requiresAuth);

router.get("/", requiresRoles([]), parseQueryParams, getSupportCaetgoriesController);
router.post("/", requiresRoles([]), createSupportCategoryController);
router.get("/matching", getMatchingSupportCategoriesController);
router.get("/:id", requiresRoles([]), getSupportCategoryController);
router.patch("/:id", requiresRoles([]), editSupportCategoryController);
router.delete("/:id", requiresRoles([]), deleteSupportCategoryController);

export default router;
