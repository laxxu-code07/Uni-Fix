import { AppError } from "../utils/AppError.js";
import { deleteUserById, issueGeneratedUserId, listUsers, updateOwnProfile, updateUserById } from "../models/userModel.js";

export async function generateRegistrationId(req, res) {
  const generatedId = await issueGeneratedUserId(req.user.id);
  res.status(201).json({ message: "Registration ID generated", ...generatedId });
}

export async function updateProfile(req, res) {
  const { name, phone, department } = req.body ?? {};
  if (name !== undefined && (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100)) {
    throw new AppError("Name must be between 2 and 100 characters", 400);
  }
  if (phone !== undefined && typeof phone !== "string") {
    throw new AppError("Phone number is not valid", 400);
  }
  if (department !== undefined && typeof department !== "string") {
    throw new AppError("Department is not valid", 400);
  }

  const user = await updateOwnProfile(req.user.id, {
    name: typeof name === "string" ? name.trim() : null,
    phone: typeof phone === "string" ? phone.trim() : null,
    department: typeof department === "string" ? department.trim() : null,
    profilePictureUrl: req.file ? `/uploads/profile-pictures/${req.file.filename}` : null,
  });
  if (!user) throw new AppError("Account not found", 404);
  res.json({ message: "Profile updated", user });
}

export async function listAllUsers(_req, res) {
  res.json({ users: await listUsers() });
}

export async function updateUser(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError("User ID is not valid", 400);

  const { name, role, phone, department } = req.body ?? {};
  if (name !== undefined && (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100)) {
    throw new AppError("Name must be between 2 and 100 characters", 400);
  }
  if (role !== undefined && !["student", "staff", "admin"].includes(role)) {
    throw new AppError("Role must be student, staff, or admin", 400);
  }
  if (phone !== undefined && typeof phone !== "string") throw new AppError("Phone number is not valid", 400);
  if (department !== undefined && typeof department !== "string") throw new AppError("Department is not valid", 400);

  let user;
  try {
    user = await updateUserById(id, {
      name: typeof name === "string" ? name.trim() : null,
      role: role ?? null,
      phone: typeof phone === "string" ? phone.trim() : null,
      department: typeof department === "string" ? department.trim() : null,
      profilePictureUrl: req.file ? `/uploads/profile-pictures/${req.file.filename}` : null,
    });
  } catch (error) {
    if (error.code === "LAST_ADMIN_REQUIRED") throw new AppError(error.message, 409);
    throw error;
  }
  if (!user) throw new AppError("User not found", 404);
  res.json({ message: "User updated", user });
}

export async function deleteUser(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError("User ID is not valid", 400);
  if (id === req.user.id) throw new AppError("You cannot delete your own admin account", 400);
  let deleted;
  try {
    deleted = await deleteUserById(id);
  } catch (error) {
    if (error.code === "LAST_ADMIN_REQUIRED") throw new AppError(error.message, 409);
    throw error;
  }
  if (!deleted) throw new AppError("User not found", 404);
  res.json({ message: "User deleted" });
}
