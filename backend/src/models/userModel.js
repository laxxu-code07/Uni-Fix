import pool from "../config/db.js";

const PUBLIC_COLUMNS = "id, name, email, role, created_at";

export async function findByEmail(email) {
  const result = await pool.query(
    "SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = $1",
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
}) {
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, unique_id, phone, department)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${PUBLIC_COLUMNS}`,
    [name, email, passwordHash, role, uniqueId, phone, department],
  );
  return result.rows[0];
}

