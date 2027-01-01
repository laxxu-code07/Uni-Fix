import bcrypt from "bcryptjs";
import { unlink } from "node:fs/promises";
import { AppError } from "../utils/AppError.js";
import {
  clearCookieOptions,
  COOKIE_NAME,
  cookieOptions,
  signToken,
} from "../utils/token.js";
import { createRegisteredUser, findByEmail } from "../models/userModel.js";
import { validateLogin, validateRegister } from "../utils/validator.js";

export async function register(req, res) {
  try {
    const validationError = validateRegister(req.body);
    if (validationError) {
      throw new AppError(validationError, 400);
    }

    const role = req.body.role ?? "student";
    if (role !== "admin" && !req.file) {
      throw new AppError("A profile picture is required for student and staff accounts", 400);
    }
    const name = req.body.name.trim();
    const email = req.body.email.trim().toLowerCase();
    const uniqueId = req.body.uniqueId?.trim() || null;
    const phone = req.body.phone?.trim() || null;
    const department = req.body.department?.trim() || null;
    const existingUser = await findByEmail(email);
    if (existingUser) {
      throw new AppError("Email already registered", 409);
    }

    const passwordHash = await bcrypt.hash(req.body.password, 10);
    let user;
    try {
      user = await createRegisteredUser({
        name,
        email,
        passwordHash,
        role,
        uniqueId,
        phone,
        department,
        profilePictureUrl: req.file ? `/uploads/profile-pictures/${req.file.filename}` : null,
        actorId: req.user?.id ?? null,
      });
    } catch (error) {
      if (error.code === "ADMIN_AUTH_REQUIRED") {
        throw new AppError(error.message, 403);
      }
      if (["GENERATED_ID_REQUIRED", "GENERATED_ID_INVALID"].includes(error.code)) {
        throw new AppError(error.message, 403);
      }
      if (error.code === "23505" && error.constraint === "users_unique_id_key") {
        throw new AppError("This Unique ID has already been used", 409);
      }
      if (error.code === "23505" && error.constraint === "users_email_key") {
        throw new AppError("Email already registered", 409);
      }
      throw error;
    }

    res.status(201).json({ message: "Registered successfully", user });
  } catch (error) {
    if (req.file?.path) {
      await unlink(req.file.path).catch(() => {});
    }
    throw error;
  }
}

export async function login(req, res) {
  const validationError = validateLogin(req.body);
  if (validationError) {
    throw new AppError(validationError, 400);
  }

  const email = req.body.email.trim().toLowerCase();
  const user = await findByEmail(email);
  const passwordMatches = user
    ? await bcrypt.compare(req.body.password, user.password_hash)
    : false;

  if (!user || !passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = signToken(user.id);
  res.cookie(COOKIE_NAME, token, cookieOptions());
  res.json({
    message: "Logged in successfully",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      unique_id: user.unique_id,
      phone: user.phone,
      department: user.department,
      profile_picture_url: user.profile_picture_url,
      created_at: user.created_at,
    },
  });
}

export function logout(_req, res) {
  res.clearCookie(COOKIE_NAME, clearCookieOptions());
  res.json({ message: "Logged out successfully" });
}

export function getCurrentUser(req, res) {
  res.json({ user: req.user });
}
