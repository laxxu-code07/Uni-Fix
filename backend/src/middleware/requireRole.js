import { AppError } from "../utils/AppError.js";

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      next(new AppError("You do not have permission to do this", 403));
      return;
    }
    next();
  };
}
