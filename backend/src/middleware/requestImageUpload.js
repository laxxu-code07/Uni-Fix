import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import multer from "multer";
import { AppError } from "../utils/AppError.js";

export const REQUEST_IMAGE_UPLOAD_DIR = path.resolve("uploads/request-images");
mkdirSync(REQUEST_IMAGE_UPLOAD_DIR, { recursive: true });

const extensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, REQUEST_IMAGE_UPLOAD_DIR),
  filename: (_req, file, callback) => callback(null, `${randomUUID()}${extensions[file.mimetype]}`),
});

export const requestImageUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!extensions[file.mimetype]) {
      callback(new AppError("Request image must be a JPG, PNG, or WebP image", 400));
      return;
    }
    callback(null, true);
  },
});
