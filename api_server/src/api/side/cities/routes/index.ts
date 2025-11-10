import { usesTransaction } from "@config/utils/mongo";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  addCityController,
  delCityController,
  getCitiesController,
  getCityController,
  setCitiesController,
} from "../controllers";

// base => /cities
const router = Router();

router.get("/", getCitiesController);

router.get("/:id", getCityController);

router.post("/", requiresAuth, requiresRoles([]), addCityController);

router.delete("/:id", requiresAuth, requiresRoles([]), delCityController);

router.patch("/", requiresAuth, requiresRoles([]), usesTransaction, setCitiesController);

export default router;
