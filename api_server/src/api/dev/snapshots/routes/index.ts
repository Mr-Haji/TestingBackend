import { SNAPSHOT_DIR } from "@config/linked/constants";
import { parseQueryParams } from "@config/linked/query";
import { acceptSnapshotFile } from "@config/utils/file";
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  createSnapshotController,
  delSnapshotController,
  editSnapshotController,
  getSnapshotsController,
  resetDatabaseController,
  restoreSnapshotController,
  getSnapshotFileController,
} from "../controllers";

// base => /snapshots
const router = Router();
router.use(requiresAuth);
router.use(requiresRoles([]));

router.post("/", acceptSnapshotFile, createSnapshotController);

router.get("/", parseQueryParams, getSnapshotsController);

router.get("/explore/:filename", getSnapshotFileController);

router.delete("/:id", delSnapshotController);

router.patch("/:id", editSnapshotController);

if (["development", "staging"].includes(process.env.APP_ENV + "")) {
  //
  router.post("/restore", restoreSnapshotController);

  router.post("/reset", resetDatabaseController);
}

export default router;
