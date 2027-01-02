export function errorHandler(error, _req, res, _next) {
  if (error.name === "MulterError") {
    const label = error.field === "requestImage" ? "Request image" : "Profile picture";
    const message = error.code === "LIMIT_FILE_SIZE"
      ? `${label} must be 5 MB or smaller`
      : `Only one ${label.toLowerCase()} can be uploaded at a time`;
    res.status(400).json({ message });
    return;
  }

  if (error.code === "23505") {
    res.status(409).json({ message: "Email already registered" });
    return;
  }

  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  const message = statusCode >= 500 ? "Internal server error" : error.message;

  if (statusCode >= 500) {
    console.error(error);
  }

  res.status(statusCode).json({ message });
}

