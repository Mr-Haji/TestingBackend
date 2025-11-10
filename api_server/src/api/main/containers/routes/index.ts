import { usesTransaction } from "@config/utils/mongo";
import { requiresAccess, requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  getContainersController,
  getContainerController,
  editContainerController,
  addContainerController,
  getContainerItemDataController,
  getContainerOrderDataController,
} from "../controllers";
import { requiresRelatedCo } from "../middleware/requiresRelatedCo";
import messageRoutes from "@modulesC/messages/routes";
import { injectQueryParams, parseQueryParams } from "@config/linked/query";

// base => /containers
const router = Router();
router.use(requiresAuth);
router.use(requiresRoles(["warehouse", "followup"]));
router.use(requiresAccess("containers"));

router.get(
  "/",
  parseQueryParams,
  // temporary hide solution
  injectQueryParams({
    _id: {
      $nin: [
        "coqvi143",
        "cougf334",
        "cofha946",
        "cohff042",
        "coljcjo58496",
        "corfs209",
        "cogiq442",
        "coefw393",
        "cocif542",
        "coiig112",
        "cowkgnr48420",
        "coumkqu33358",
        "coqqqgy19438",
      ],
    },
  }),
  getContainersController
);

router.get("/:id", requiresRelatedCo, getContainerController);

router.get("/:id/metadata", requiresRelatedCo, getContainerItemDataController);

router.get("/:id/orders", requiresRelatedCo, getContainerOrderDataController);

router.post("/", requiresRoles(["warehouse"], true), usesTransaction, addContainerController);

router.patch("/:id", requiresRoles(["warehouse"]), requiresRelatedCo, usesTransaction, editContainerController);

router.use("/:id/messages", requiresRelatedCo, messageRoutes);

export default router;
