import { findPublicById } from "../models/userModel.js";
import { COOKIE_NAME, verifyToken } from "../utils/token.js";
import { AppError } from "../utils/AppError.js";

export async function optionalAuth(req, _res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    next();
    return;
  }

  try {
    const payload = verifyToken(token);
    const user = await findPublicById(payload.sub);
    if (!user) throw new AppError("The account for this token no longer exists", 401);
    req.user = user;
    next();
  } catch (error) {
    next(error instanceof AppError ? error : new AppError("Authentication token is invalid or expired", 401));
  }
}
