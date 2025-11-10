import { acceptAudio, acceptFile, acceptImage } from "@config/utils/storage"; //  acceptFile, acceptAudio
import { requiresAuth, requiresRoles } from "@config/linked/utils";
import { Router } from "express";
import {
  delImageController,
  moveImageController,
  newJdenticonController,
  uploadImageController,
  uploadFileController,
  uploadAudioController,
} from "../controllers";
import { requiresInternal } from "@linked/utils";
import { usesThrottle } from "../middleware/usesThrottle";

// base => /media
const router = Router();

router.post("/image", requiresAuth, usesThrottle, acceptImage, uploadImageController);

router.patch(["/image", "/audio"], requiresInternal, moveImageController);

router.delete(["/image", "/audio"], requiresInternal, delImageController);

router.post("/file", requiresAuth, requiresRoles(["payman"]), acceptFile, uploadFileController);

router.post("/audio", requiresAuth, usesThrottle, acceptAudio, uploadAudioController);

router.post("/jdenticon", requiresInternal, newJdenticonController);

export default router;
