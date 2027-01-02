const ALLOWED_STATUSES = ["pending", "in_progress", "resolved"];

export function validateRequestDetails(body) {
  const { title, description, category, location } = body ?? {};
  if (
    typeof title !== "string" ||
    typeof description !== "string" ||
    typeof category !== "string" ||
    typeof location !== "string"
  ) {
    return "Title, description, category, and location are required";
  }
  if (title.trim().length < 3 || title.trim().length > 120) {
    return "Title must be between 3 and 120 characters";
  }
  if (description.trim().length < 10 || description.trim().length > 2000) {
    return "Description must be between 10 and 2000 characters";
  }
  if (category.trim().length < 2 || category.trim().length > 60) {
    return "Category must be between 2 and 60 characters";
  }
  if (location.trim().length < 2 || location.trim().length > 160) {
    return "Location must be between 2 and 160 characters";
  }
  return null;
}

export function validateRequestStatus(status) {
  if (!ALLOWED_STATUSES.includes(status)) {
    return "Status must be pending, in_progress, or resolved";
  }
  return null;
}

  export function validateRequestPriority(priority) {
    if (!["normal", "high", "critical"].includes(priority)) {
      return "Priority must be normal, high, or critical";
    }
    return null;
  }

export function cleanRequestDetails(body) {
  return {
    title: body.title.trim(),
    description: body.description.trim(),
    category: body.category.trim(),
    location: body.location.trim(),
  };
}

export function validateRequestFeedback(body) {
  if (!Number.isInteger(body?.rating) || body.rating < 1 || body.rating > 5) {
    return "Rating must be a whole number from 1 to 5";
  }
  if (body.comment !== undefined && (typeof body.comment !== "string" || body.comment.trim().length > 1000)) {
    return "Feedback comment must be no more than 1000 characters";
  }
  return null;
}
