import { Router } from "express";
import {
  createRequest,
  deleteRequest,
  getAdminDashboard,
  getRequest,
  listRequests,
  listRequestStatusHistory,
  updateRequest,
} from "../controllers/maintenanceRequestController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireRole } from "../middleware/requireRole.js";

const router = Router();

router.use(requireAuth);
router.get("/admin/dashboard", requireRole("admin"), getAdminDashboard);
router.get("/history", listRequestStatusHistory);
router.get("/", listRequests);
router.get("/:id", getRequest);
router.post("/", requireRole("student", "staff"), createRequest);
router.patch("/:id", updateRequest);
router.delete("/:id", deleteRequest);

export default router;
