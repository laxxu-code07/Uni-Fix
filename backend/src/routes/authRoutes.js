import { Router } from "express";
import {
  getCurrentUser,
  login,
  logout,
  register,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { profilePictureUpload } from "../middleware/profilePictureUpload.js";
import { optionalAuth } from "../middleware/optionalAuth.js";

const router = Router();

router.post("/register", optionalAuth, profilePictureUpload.single("profilePicture"), register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", requireAuth, getCurrentUser);

export default router;

