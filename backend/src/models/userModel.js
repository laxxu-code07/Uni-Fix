import pool from "../config/db.js";

const PUBLIC_COLUMNS = "id, name, email, role, unique_id, phone, department, profile_picture_url, created_at";

export async function findByEmail(email) {
  const result = await pool.query(
    `SELECT id, name, email, password_hash, role, unique_id, phone, department, profile_picture_url, created_at
     FROM users WHERE email = $1`,
    [email],
  );
  return result.rows[0] ?? null;
}

export async function findPublicById(id) {
  const result = await pool.query(
    `SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function createUser({
  name,
  email,
  passwordHash,
  role = "student",
  uniqueId = null,
  phone = null,
  department = null,
  profilePictureUrl = null,
}) {
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, unique_id, phone, department, profile_picture_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${PUBLIC_COLUMNS}`,
    [name, email, passwordHash, role, uniqueId, phone, department, profilePictureUrl],
  );
  return result.rows[0];
}

export async function updateOwnProfile(userId, { name, phone, department, profilePictureUrl }) {
  const result = await pool.query(
    `UPDATE users
     SET name = COALESCE($2, name),
         phone = COALESCE($3, phone),
         department = COALESCE($4, department),
         profile_picture_url = COALESCE($5, profile_picture_url)
     WHERE id = $1
     RETURNING ${PUBLIC_COLUMNS}`,
    [userId, name, phone, department, profilePictureUrl],
  );
  return result.rows[0] ?? null;
}

export async function listUsers() {
  const result = await pool.query(`SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY created_at DESC, id DESC`);
  return result.rows;
}

export async function updateUserById(userId, { name, role, phone, department, profilePictureUrl }) {
  const result = await pool.query(
    `UPDATE users
     SET name = COALESCE($2, name),
         role = COALESCE($3, role),
         phone = COALESCE($4, phone),
         department = COALESCE($5, department),
         profile_picture_url = COALESCE($6, profile_picture_url)
     WHERE id = $1
     RETURNING ${PUBLIC_COLUMNS}`,
    [userId, name, role, phone, department, profilePictureUrl],
  );
  return result.rows[0] ?? null;
}

export async function deleteUserById(userId) {
  const result = await pool.query("DELETE FROM users WHERE id = $1 RETURNING id", [userId]);
  return result.rows[0] ?? null;
}

