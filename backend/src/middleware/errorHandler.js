export function errorHandler(error, _req, res, _next) {
  if (error.name === "MulterError") {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "Profile picture must be 5 MB or smaller"
      : "Only one profile picture can be uploaded at a time";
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

