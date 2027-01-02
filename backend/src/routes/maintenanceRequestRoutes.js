import { Router } from "express";
import {
  createRequest,
  deleteRequest,
  getAdminDashboard,
  getAdminRequestDirectory,
  getRequest,
  listRequests,
  listRequestStatusHistory,
  listRequestFeedback,
  submitRequestFeedback,
  updateRequest,
} from "../controllers/maintenanceRequestController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireRole } from "../middleware/requireRole.js";

const router = Router();

router.use(requireAuth);
router.get("/admin/dashboard", requireRole("admin"), getAdminDashboard);
router.get("/admin/directory", requireRole("admin"), getAdminRequestDirectory);
router.get("/feedback", requireRole("admin"), listRequestFeedback);
router.get("/history", listRequestStatusHistory);
router.get("/", listRequests);
router.post("/:id/feedback", requireRole("student", "staff"), submitRequestFeedback);
router.get("/:id", getRequest);
router.post("/", requireRole("student", "staff"), createRequest);
router.patch("/:id", updateRequest);
router.delete("/:id", deleteRequest);

export default router;
