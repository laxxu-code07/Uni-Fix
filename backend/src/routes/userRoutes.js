import { Router } from "express";
import { deleteUser, listAllUsers, updateProfile, updateUser } from "../controllers/userController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireRole } from "../middleware/requireRole.js";
import { profilePictureUpload } from "../middleware/profilePictureUpload.js";

const router = Router();

router.patch("/me", requireAuth, profilePictureUpload.single("profilePicture"), updateProfile);
router.get("/", requireAuth, requireRole("admin"), listAllUsers);
router.patch("/:id", requireAuth, requireRole("admin"), profilePictureUpload.single("profilePicture"), updateUser);
router.delete("/:id", requireAuth, requireRole("admin"), deleteUser);

export default router;
