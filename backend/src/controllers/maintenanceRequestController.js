import { AppError } from "../utils/AppError.js";
import * as Requests from "../models/maintenanceRequestModel.js";
import {
  cleanRequestDetails,
  validateRequestDetails,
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

export async function getRequest(req, res) {
  const request = await Requests.findRequestById(parseId(req.params.id));
  if (!request || (req.user.role === "student" && request.created_by !== req.user.id)) {
    throw new AppError("Request not found", 404);
  }
  res.json(request);
}

export async function createRequest(req, res) {
  const values = ensureValidDetails(req.body);
  const request = await Requests.createRequest({ ...values, userId: req.user.id });
  res.status(201).json({ message: "Request created successfully", request });
}

export async function updateRequest(req, res) {
  const id = parseId(req.params.id);
  const current = await Requests.findRequestById(id);
  if (!current) throw new AppError("Request not found", 404);

  if (req.user.role === "student") {
    if (current.created_by !== req.user.id) {
      throw new AppError("Request not found", 404);
    }
    if (current.status !== "pending") {
      throw new AppError("Only pending requests can be edited", 403);
    }
    if (Object.hasOwn(req.body ?? {}, "status")) {
      throw new AppError("Students cannot change request status", 403);
    }
    const values = ensureValidDetails(req.body);
    const request = await Requests.updateStudentRequest(id, values, req.user.id);
    if (!request) throw new AppError("Request could not be updated", 409);
    res.json({ message: "Request updated successfully", request });
    return;
  }

  if (req.user.role === "staff") {
    const bodyKeys = Object.keys(req.body ?? {});
    if (bodyKeys.some((key) => key !== "status")) {
      throw new AppError("Staff can only change request status", 403);
    }
    const statusError = validateRequestStatus(req.body?.status);
    if (statusError) throw new AppError(statusError, 400);
    const request = await Requests.updateRequestStatus(id, req.body.status);
    res.json({ message: "Request status updated successfully", request });
    return;
  }

  if (req.user.role === "admin") {
    const values = ensureValidDetails({ ...current, ...(req.body ?? {}) });
    const status = req.body?.status ?? current.status;
    const statusError = validateRequestStatus(status);
    if (statusError) throw new AppError(statusError, 400);
    const request = await Requests.updateAdminRequest(id, { ...values, status });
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

  if (req.user.role === "student") {
    const current = await Requests.findRequestById(id);
    if (!current || current.created_by !== req.user.id) {
      throw new AppError("Request not found", 404);
    }
    if (current.status !== "pending") {
      throw new AppError("Only pending requests can be deleted", 403);
    }
    const request = await Requests.deleteStudentRequest(id, req.user.id);
    if (!request) throw new AppError("Request could not be deleted", 409);
    res.json({ message: "Request deleted successfully", request });
    return;
  }

  throw new AppError("You do not have permission to do this", 403);
}
