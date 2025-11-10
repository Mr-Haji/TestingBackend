import { parseQueryParams } from "@config/linked/query";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  createBannerController,
  deleteBannerController,
  editBannerController,
  getBannerController,
  getBannersController,
  getMatchingBannersController,
} from "../controllers";

// base => /banners
const router = Router();

router.use(requiresAuth);

// get all banners
router.get("/", requiresRoles([]), parseQueryParams, getBannersController);

// create banner
router.post("/", requiresRoles([]), createBannerController);

// get matching banner // must be above :id
router.get("/matching", getMatchingBannersController);

// get banner
router.get("/:id", requiresRoles([]), getBannerController);

// edit a banner
router.patch("/:id", requiresRoles([]), editBannerController);

// delete a banner
router.delete("/:id", requiresRoles([]), deleteBannerController);

export default router;
