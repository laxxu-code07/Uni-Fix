import { AppError } from "../utils/AppError.js";
import * as Requests from "../models/maintenanceRequestModel.js";
import { getAdminDashboardData, getAdminRequestBreakdown } from "../models/adminDashboardModel.js";
import {
  cleanRequestDetails,
  validateRequestFeedback,
  validateRequestDetails,
  validateRequestPriority,
  validateRequestStatus,
} from "../utils/requestValidator.js";

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError("Invalid request id", 400);
  }
  return id;
}

function ensureValidDetails(body) {
  const error = validateRequestDetails(body);
  if (error) throw new AppError(error, 400);
  return cleanRequestDetails(body);
}

export async function listRequests(req, res) {
  const requests = await Requests.findAllRequests({
    userId: req.user.id,
    role: req.user.role,
  });
  res.json(requests);
}

export async function getAdminDashboard(_req, res) {
  res.json(await getAdminDashboardData());
}

export async function getAdminRequestDirectory(req, res) {
  const dimension = req.query.by;
  if (!["category", "location"].includes(dimension)) {
    throw new AppError("Breakdown must be category or location", 400);
  }
  res.json({ dimension, items: await getAdminRequestBreakdown(dimension) });
}

export async function listRequestStatusHistory(req, res) {
  const history = await Requests.findRequestStatusHistory({
    userId: req.user.id,
    role: req.user.role,
  });
  res.json({ history });
}

export async function listRequestFeedback(_req, res) {
  res.json({ feedback: await Requests.findAllRequestFeedback() });
}

export async function submitRequestFeedback(req, res) {
  const requestId = parseId(req.params.id);
  const validationError = validateRequestFeedback(req.body);
  if (validationError) throw new AppError(validationError, 400);

  try {
    const feedback = await Requests.createRequestFeedback({
      requestId,
      userId: req.user.id,
      rating: req.body.rating,
      comment: req.body.comment?.trim() ?? "",
    });
    res.status(201).json({ message: "Feedback submitted", feedback });
  } catch (error) {
    if (error.code === "REQUEST_NOT_FOUND") throw new AppError(error.message, 404);
    if (error.code === "FEEDBACK_REQUEST_NOT_RESOLVED") throw new AppError(error.message, 409);
    if (error.code === "23505" && error.constraint === "maintenance_request_feedback_user_request_key") {
      throw new AppError("You have already submitted feedback for this request", 409);
    }
    throw error;
  }
}

export async function getRequest(req, res) {
  const request = await Requests.findRequestById(parseId(req.params.id), {
    includeSubmitter: req.user.role === "admin",
  });
  if (!request || (req.user.role !== "admin" && request.created_by !== req.user.id)) {
    throw new AppError("Request not found", 404);
  }
  res.json(request);
}

export async function createRequest(req, res) {
  if (Object.hasOwn(req.body ?? {}, "priority")) {
    throw new AppError("Only admins can change request priority", 403);
  }
  const values = ensureValidDetails(req.body);
  const request = await Requests.createRequest({ ...values, userId: req.user.id });
  res.status(201).json({ message: "Request created successfully", request });
}

export async function updateRequest(req, res) {
  const id = parseId(req.params.id);
  const current = await Requests.findRequestById(id);
  if (!current) throw new AppError("Request not found", 404);

  if (req.user.role === "student" || req.user.role === "staff") {
    if (current.created_by !== req.user.id) {
      throw new AppError("Request not found", 404);
    }
    if (current.status !== "pending") {
      throw new AppError("Only pending requests can be edited", 403);
    }
    if (Object.hasOwn(req.body ?? {}, "status") || Object.hasOwn(req.body ?? {}, "priority")) {
      throw new AppError("Students and Staff cannot change request status or priority", 403);
    }
    const values = ensureValidDetails(req.body);
    const request = await Requests.updateOwnRequest(id, values, req.user.id);
    if (!request) throw new AppError("Request could not be updated", 409);
    res.json({ message: "Request updated successfully", request });
    return;
  }

  if (req.user.role === "admin") {
    const values = ensureValidDetails({ ...current, ...(req.body ?? {}) });
    const status = req.body?.status ?? current.status;
    const statusError = validateRequestStatus(status);
    if (statusError) throw new AppError(statusError, 400);
    const priority = req.body?.priority ?? current.priority ?? "normal";
    const priorityError = validateRequestPriority(priority);
    if (priorityError) throw new AppError(priorityError, 400);
    const request = await Requests.updateAdminRequest(id, { ...values, status, priority }, req.user.id);
    if (!request) throw new AppError("Request not found", 404);
    res.json({ message: "Request updated successfully", request });
    return;
  }

  throw new AppError("You do not have permission to do this", 403);
}

export async function deleteRequest(req, res) {
  const id = parseId(req.params.id);

  if (req.user.role === "admin") {
    const request = await Requests.deleteRequest(id);
    if (!request) throw new AppError("Request not found", 404);
    res.json({ message: "Request deleted successfully", request });
    return;
  }

  if (req.user.role === "student" || req.user.role === "staff") {
    const current = await Requests.findRequestById(id);
    if (!current || current.created_by !== req.user.id) {
      throw new AppError("Request not found", 404);
    }
    if (current.status !== "pending") {
      throw new AppError("Only pending requests can be deleted", 403);
    }
    const request = await Requests.deleteOwnRequest(id, req.user.id);
    if (!request) throw new AppError("Request could not be deleted", 409);
    res.json({ message: "Request deleted successfully", request });
    return;
  }

  throw new AppError("You do not have permission to do this", 403);
}
