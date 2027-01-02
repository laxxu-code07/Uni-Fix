import { Router } from "express";
import {
  createRequest,
  deleteRequest,
  getAdminDashboard,
  getAdminRequestDirectory,
  getRequest,
  getRequestImage,
  listRequests,
  listRequestStatusHistory,
  listRequestFeedback,
  submitRequestFeedback,
  updateRequest,
} from "../controllers/maintenanceRequestController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireRole } from "../middleware/requireRole.js";
import { requestImageUpload } from "../middleware/requestImageUpload.js";

const router = Router();

router.use(requireAuth);
router.get("/admin/dashboard", requireRole("admin"), getAdminDashboard);
router.get("/admin/directory", requireRole("admin"), getAdminRequestDirectory);
router.get("/feedback", requireRole("admin"), listRequestFeedback);
router.get("/history", listRequestStatusHistory);
router.get("/", listRequests);
router.post("/:id/feedback", requireRole("student", "staff"), submitRequestFeedback);
router.get("/:id/image", getRequestImage);
router.get("/:id", getRequest);
router.post("/", requireRole("student", "staff"), requestImageUpload.single("requestImage"), createRequest);
router.patch("/:id", requestImageUpload.single("requestImage"), updateRequest);
router.delete("/:id", deleteRequest);

export default router;
